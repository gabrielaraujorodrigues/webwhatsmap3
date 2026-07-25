import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable, roomsTable } from "@workspace/db";
import { GetOnlineStatsResponse } from "@workspace/api-zod";
import { mapUser } from "./users";

const router: IRouter = Router();

router.get("/online-stats", async (req, res): Promise<void> => {
  const onlineUsers = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.isOnline, true));

  const rooms = await db.select().from(roomsTable);
  const roomMap = new Map(rooms.map((r) => [r.id, r]));

  const roomPresenceMap = new Map<
    number,
    { users: typeof onlineUsers; room: (typeof rooms)[0] }
  >();

  let usersWithoutRoom = 0;

  for (const user of onlineUsers) {
    if (user.currentRoomId !== null && roomMap.has(user.currentRoomId)) {
      const existing = roomPresenceMap.get(user.currentRoomId);
      if (existing) {
        existing.users.push(user);
      } else {
        roomPresenceMap.set(user.currentRoomId, {
          users: [user],
          room: roomMap.get(user.currentRoomId)!,
        });
      }
    } else {
      usersWithoutRoom++;
    }
  }

  const roomPresence = Array.from(roomPresenceMap.entries()).map(
    ([roomId, { users, room }]) => ({
      roomId,
      roomName: room.name,
      roomType: room.type,
      userCount: users.length,
      users: users.map(mapUser),
    })
  );

  const result = {
    totalOnline: onlineUsers.length,
    roomPresence,
    usersWithoutRoom,
  };

  res.json(GetOnlineStatsResponse.parse(result));
});

export { router as statsRouter };
