import type { Server as HttpServer } from "http";
import { Server } from "socket.io";
import { eq, sql } from "drizzle-orm";
import {
  db,
  usersTable,
  musicRequestsTable,
  entryRequestsTable,
  gossipMessagesTable,
} from "@workspace/db";
import { logger } from "./lib/logger";

export function createSocketServer(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    path: "/api/socket.io",
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
    transports: ["websocket", "polling"],
  });

  // Track socket ↔ userId mappings
  const socketToUser = new Map<string, number>();
  const userToSocket = new Map<number, string>();

  // Track first user in each room (host for approval)
  const roomHosts = new Map<number, number>(); // roomId → userId

  io.on("connection", (socket) => {
    logger.info({ socketId: socket.id }, "Socket connected");

    // ── IDENTIFY ──────────────────────────────────────────────────────────
    socket.on("identify", async ({ userId }: { userId: number }) => {
      socketToUser.set(socket.id, userId);
      userToSocket.set(userId, socket.id);

      await db
        .update(usersTable)
        .set({ isOnline: true })
        .where(eq(usersTable.id, userId));

      await broadcastPresence(io, socketToUser);
      logger.info({ socketId: socket.id, userId }, "User identified");
    });

    // ── JOIN ROOM ─────────────────────────────────────────────────────────
    socket.on(
      "join-room",
      async ({ userId, roomId }: { userId: number; roomId: number }) => {
        // Leave any previous rooms
        const prevRooms = Array.from(socket.rooms).filter((r) => r !== socket.id);
        for (const r of prevRooms) {
          const prevRoomId = parseInt(r.replace("room:", ""), 10);
          if (!isNaN(prevRoomId) && roomHosts.get(prevRoomId) === userId) {
            roomHosts.delete(prevRoomId);
          }
          socket.leave(r);
        }

        socket.join(`room:${roomId}`);

        // Set host if this is the first user in the room
        const roomMembers = await io.in(`room:${roomId}`).fetchSockets();
        if (roomMembers.length === 1) {
          roomHosts.set(roomId, userId);
          logger.info({ userId, roomId }, "User is room host");
        }

        const [user] = await db
          .update(usersTable)
          .set({ currentRoomId: roomId })
          .where(eq(usersTable.id, userId))
          .returning();

        if (user) {
          const userData = buildUserData(user);
          const isHost = roomHosts.get(roomId) === userId;

          io.to(`room:${roomId}`).emit("user-joined-room", { user: userData, roomId, isHost });
          io.to(socket.id).emit("room-host-status", {
            isHost,
            roomId,
          });
        }

        await broadcastPresence(io, socketToUser);
        logger.info({ userId, roomId }, "User joined room");
      }
    );

    // ── LEAVE ROOM ────────────────────────────────────────────────────────
    socket.on(
      "leave-room",
      async ({ userId, roomId }: { userId: number; roomId: number }) => {
        socket.leave(`room:${roomId}`);

        if (roomHosts.get(roomId) === userId) {
          roomHosts.delete(roomId);
        }

        await db
          .update(usersTable)
          .set({ currentRoomId: null })
          .where(eq(usersTable.id, userId));

        io.to(`room:${roomId}`).emit("user-left-room", { userId, roomId });
        await broadcastPresence(io, socketToUser);
        logger.info({ userId, roomId }, "User left room");
      }
    );

    // ── ROOM CHAT MESSAGE ─────────────────────────────────────────────────
    socket.on(
      "send-message",
      async ({
        roomId,
        userId,
        content,
      }: {
        roomId: number;
        userId: number;
        content: string;
      }) => {
        const user = await db
          .select()
          .from(usersTable)
          .where(eq(usersTable.id, userId))
          .limit(1);

        if (user.length === 0) return;

        const message = {
          roomId,
          userId,
          content,
          userName: user[0].displayName,
          userNumber: user[0].whatsappNumber,
          avatarConfig: user[0].avatarConfig,
          createdAt: new Date().toISOString(),
        };

        io.to(`room:${roomId}`).emit("room-message", message);
        logger.info({ userId, roomId }, "Room message sent");
      }
    );

    // ── ENTRY REQUEST (knock on door) ─────────────────────────────────────
    socket.on(
      "request-entry",
      async ({ userId, roomId }: { userId: number; roomId: number }) => {
        const user = await db
          .select()
          .from(usersTable)
          .where(eq(usersTable.id, userId))
          .limit(1);

        if (user.length === 0) return;

        const [er] = await db
          .insert(entryRequestsTable)
          .values({ roomId, userId })
          .returning();

        const hostId = roomHosts.get(roomId);
        const hostSocketId = hostId !== undefined ? userToSocket.get(hostId) : undefined;

        const payload = {
          requestId: er.id,
          userId,
          roomId,
          userName: user[0].displayName,
          userNumber: user[0].whatsappNumber,
          avatarConfig: user[0].avatarConfig,
        };

        if (hostSocketId) {
          io.to(hostSocketId).emit("entry-request-received", payload);
        } else {
          // No host — auto-approve
          await db
            .update(entryRequestsTable)
            .set({ status: "approved" })
            .where(eq(entryRequestsTable.id, er.id));
          await db
            .update(usersTable)
            .set({ currentRoomId: roomId })
            .where(eq(usersTable.id, userId));
          socket.join(`room:${roomId}`);
          roomHosts.set(roomId, userId);
          io.to(socket.id).emit("entry-approved", { roomId, requestId: er.id });
          await broadcastPresence(io, socketToUser);
        }

        logger.info({ userId, roomId }, "Entry request sent");
      }
    );

    // ── APPROVE ENTRY ─────────────────────────────────────────────────────
    socket.on(
      "approve-entry",
      async ({ requestId, userId }: { requestId: number; userId: number }) => {
        const [er] = await db
          .update(entryRequestsTable)
          .set({ status: "approved" })
          .where(eq(entryRequestsTable.id, requestId))
          .returning();

        if (!er) return;

        await db
          .update(usersTable)
          .set({ currentRoomId: er.roomId })
          .where(eq(usersTable.id, er.userId));

        const targetSocketId = userToSocket.get(er.userId);
        if (targetSocketId) {
          const targetSocket = io.sockets.sockets.get(targetSocketId);
          if (targetSocket) {
            targetSocket.join(`room:${er.roomId}`);
          }
          io.to(targetSocketId).emit("entry-approved", {
            roomId: er.roomId,
            requestId,
          });
        }

        io.to(`room:${er.roomId}`).emit("entry-request-resolved", {
          requestId,
          status: "approved",
          userId: er.userId,
        });

        await broadcastPresence(io, socketToUser);
        logger.info({ requestId, userId }, "Entry approved");
      }
    );

    // ── REJECT ENTRY ──────────────────────────────────────────────────────
    socket.on("reject-entry", async ({ requestId }: { requestId: number }) => {
      const [er] = await db
        .update(entryRequestsTable)
        .set({ status: "rejected" })
        .where(eq(entryRequestsTable.id, requestId))
        .returning();

      if (!er) return;

      const targetSocketId = userToSocket.get(er.userId);
      if (targetSocketId) {
        io.to(targetSocketId).emit("entry-rejected", { roomId: er.roomId, requestId });
      }

      io.to(`room:${er.roomId}`).emit("entry-request-resolved", {
        requestId,
        status: "rejected",
        userId: er.userId,
      });

      logger.info({ requestId }, "Entry rejected");
    });

    // ── MUSIC REQUEST ─────────────────────────────────────────────────────
    socket.on(
      "request-music",
      async ({
        roomId,
        userId,
        songTitle,
        songArtist,
        youtubeUrl,
      }: {
        roomId: number;
        userId: number;
        songTitle: string;
        songArtist: string;
        youtubeUrl?: string;
      }) => {
        const user = await db
          .select({ displayName: usersTable.displayName })
          .from(usersTable)
          .where(eq(usersTable.id, userId))
          .limit(1);

        const [mr] = await db
          .insert(musicRequestsTable)
          .values({ roomId, userId, songTitle, songArtist, youtubeUrl: youtubeUrl ?? null })
          .returning();

        const payload = {
          id: mr.id,
          roomId,
          userId,
          userName: user[0]?.displayName ?? "Unknown",
          songTitle,
          songArtist,
          youtubeUrl: youtubeUrl ?? null,
          votes: 0,
          status: "queued",
          createdAt: mr.createdAt.toISOString(),
        };

        io.to(`room:${roomId}`).emit("music-queue-updated", { action: "added", song: payload });
        logger.info({ userId, roomId, songTitle }, "Music requested");
      }
    );

    // ── VOTE MUSIC ────────────────────────────────────────────────────────
    socket.on(
      "vote-music",
      async ({
        roomId,
        requestId,
        userId,
      }: {
        roomId: number;
        requestId: number;
        userId: number;
      }) => {
        const [mr] = await db
          .update(musicRequestsTable)
          .set({ votes: sql`${musicRequestsTable.votes} + 1` })
          .where(eq(musicRequestsTable.id, requestId))
          .returning();

        if (!mr) return;

        io.to(`room:${roomId}`).emit("music-queue-updated", {
          action: "voted",
          requestId,
          votes: mr.votes,
        });

        logger.info({ userId, requestId }, "Music voted");
      }
    );

    // ── GOSSIP MESSAGE ────────────────────────────────────────────────────
    socket.on(
      "send-gossip-message",
      async ({
        gossipRoomId,
        userId,
        content,
      }: {
        gossipRoomId: number;
        userId: number;
        content: string;
      }) => {
        const user = await db
          .select()
          .from(usersTable)
          .where(eq(usersTable.id, userId))
          .limit(1);

        if (user.length === 0) return;

        const [msg] = await db
          .insert(gossipMessagesTable)
          .values({ gossipRoomId, userId, content })
          .returning();

        const payload = {
          id: msg.id,
          gossipRoomId,
          userId,
          content,
          userName: user[0].displayName,
          userNumber: user[0].whatsappNumber,
          avatarConfig: user[0].avatarConfig,
          createdAt: msg.createdAt.toISOString(),
        };

        io.to(`gossip:${gossipRoomId}`).emit("gossip-message", payload);
        logger.info({ userId, gossipRoomId }, "Gossip message sent");
      }
    );

    // ── JOIN GOSSIP ROOM ──────────────────────────────────────────────────
    socket.on(
      "join-gossip",
      ({ userId, gossipRoomId }: { userId: number; gossipRoomId: number }) => {
        socket.join(`gossip:${gossipRoomId}`);
        logger.info({ userId, gossipRoomId }, "User joined gossip room");
      }
    );

    // ── INVITE ────────────────────────────────────────────────────────────
    socket.on("send-invite", ({ invite }: { invite: unknown }) => {
      const userId = (invite as { toUserId: number }).toUserId;
      const targetSocketId = userToSocket.get(userId);
      if (targetSocketId) {
        io.to(targetSocketId).emit("invite-received", invite);
      }
    });

    // ── MARRIAGE PROPOSAL ─────────────────────────────────────────────────
    socket.on("send-marriage-proposal", ({ marriage }: { marriage: unknown }) => {
      const userId = (marriage as { proposedToId: number }).proposedToId;
      const targetSocketId = userToSocket.get(userId);
      if (targetSocketId) {
        io.to(targetSocketId).emit("marriage-proposal", marriage);
      }
    });

    // ── DISCONNECT ────────────────────────────────────────────────────────
    socket.on("disconnect", async () => {
      const userId = socketToUser.get(socket.id);
      if (userId !== undefined) {
        socketToUser.delete(socket.id);
        userToSocket.delete(userId);

        // Remove from room host map
        for (const [roomId, hostId] of roomHosts.entries()) {
          if (hostId === userId) {
            roomHosts.delete(roomId);
            // Assign new host from remaining room members
            const roomMembers = await io.in(`room:${roomId}`).fetchSockets();
            if (roomMembers.length > 0) {
              const firstSocket = roomMembers[0];
              const newHostId = socketToUser.get(firstSocket.id);
              if (newHostId !== undefined) {
                roomHosts.set(roomId, newHostId);
                io.to(firstSocket.id).emit("room-host-status", { isHost: true, roomId });
              }
            }
          }
        }

        await db
          .update(usersTable)
          .set({ isOnline: false, currentRoomId: null })
          .where(eq(usersTable.id, userId));

        io.emit("user-left-map", { userId });
        await broadcastPresence(io, socketToUser);
        logger.info({ socketId: socket.id, userId }, "User disconnected");
      }
    });
  });

  return io;
}

function buildUserData(u: typeof usersTable.$inferSelect) {
  return {
    id: u.id,
    whatsappName: u.whatsappName,
    whatsappNumber: u.whatsappNumber,
    displayName: u.displayName,
    avatarConfig: u.avatarConfig,
    currentRoomId: u.currentRoomId,
    marriedToId: u.marriedToId,
    isOnline: u.isOnline,
    groupId: u.groupId ?? null,
    createdAt: u.createdAt.toISOString(),
  };
}

async function broadcastPresence(io: Server, socketToUser: Map<string, number>) {
  const onlineUsers = await db
    .select({
      id: usersTable.id,
      currentRoomId: usersTable.currentRoomId,
    })
    .from(usersTable)
    .where(eq(usersTable.isOnline, true));

  const presenceMap: Record<number, number | null> = {};
  for (const u of onlineUsers) {
    presenceMap[u.id] = u.currentRoomId;
  }

  io.emit("presence-update", presenceMap);
}
