import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, gossipRoomsTable, gossipMessagesTable, usersTable } from "@workspace/db";
import {
  ListGossipRoomsResponse,
  CreateGossipRoomBody,
  CreateGossipRoomResponse,
  GetGossipMessagesParams,
  GetGossipMessagesResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/gossip-rooms", async (req, res): Promise<void> => {
  const rooms = await db.select().from(gossipRoomsTable).orderBy(desc(gossipRoomsTable.createdAt));

  const allUsers = await db
    .select({ id: usersTable.id, displayName: usersTable.displayName })
    .from(usersTable);
  const userMap = new Map(allUsers.map((u) => [u.id, u.displayName]));

  const result = rooms.map((r) => ({
    id: r.id,
    name: r.name,
    creatorId: r.creatorId,
    creatorName: userMap.get(r.creatorId) ?? "Unknown",
    memberIds: (r.memberIds as number[]) ?? [],
    memberCount: ((r.memberIds as number[]) ?? []).length,
    createdAt: r.createdAt.toISOString(),
  }));

  res.json(ListGossipRoomsResponse.parse(result));
});

router.post("/gossip-rooms", async (req, res): Promise<void> => {
  const parsed = CreateGossipRoomBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const allUsers = await db
    .select({ id: usersTable.id, displayName: usersTable.displayName })
    .from(usersTable);
  const userMap = new Map(allUsers.map((u) => [u.id, u.displayName]));

  const memberIds = Array.from(
    new Set([parsed.data.creatorId, ...parsed.data.memberIds])
  );

  const [room] = await db
    .insert(gossipRoomsTable)
    .values({
      name: parsed.data.name,
      creatorId: parsed.data.creatorId,
      memberIds,
    })
    .returning();

  const result = {
    id: room.id,
    name: room.name,
    creatorId: room.creatorId,
    creatorName: userMap.get(room.creatorId) ?? "Unknown",
    memberIds: (room.memberIds as number[]) ?? [],
    memberCount: ((room.memberIds as number[]) ?? []).length,
    createdAt: room.createdAt.toISOString(),
  };

  res.status(201).json(CreateGossipRoomResponse.parse(result));
});

router.get("/gossip-rooms/:gossipRoomId/messages", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.gossipRoomId)
    ? req.params.gossipRoomId[0]
    : req.params.gossipRoomId;
  const parsed = GetGossipMessagesParams.safeParse({ gossipRoomId: parseInt(rawId, 10) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid gossipRoomId" });
    return;
  }

  const messages = await db
    .select({
      id: gossipMessagesTable.id,
      gossipRoomId: gossipMessagesTable.gossipRoomId,
      userId: gossipMessagesTable.userId,
      content: gossipMessagesTable.content,
      createdAt: gossipMessagesTable.createdAt,
      displayName: usersTable.displayName,
      whatsappNumber: usersTable.whatsappNumber,
      avatarConfig: usersTable.avatarConfig,
    })
    .from(gossipMessagesTable)
    .innerJoin(usersTable, eq(gossipMessagesTable.userId, usersTable.id))
    .where(eq(gossipMessagesTable.gossipRoomId, parsed.data.gossipRoomId))
    .orderBy(gossipMessagesTable.createdAt)
    .limit(100);

  const result = messages.map((m) => ({
    id: m.id,
    roomId: null as null,
    userId: m.userId,
    content: m.content,
    userName: m.displayName,
    userNumber: m.whatsappNumber,
    avatarConfig: m.avatarConfig as object,
    createdAt: m.createdAt.toISOString(),
  }));

  res.json(GetGossipMessagesResponse.parse(result));
});

export { router as gossipRouter };
