import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, roomsTable, usersTable } from "@workspace/db";
import {
  GetRoomUsersParams,
  ListRoomsResponse,
  GetRoomUsersResponse,
} from "@workspace/api-zod";
import { mapUser } from "./users";

const router: IRouter = Router();

router.get("/rooms", async (req, res): Promise<void> => {
  const rooms = await db.select().from(roomsTable).orderBy(roomsTable.id);

  const userCounts = await db
    .select({ roomId: usersTable.currentRoomId })
    .from(usersTable)
    .where(eq(usersTable.isOnline, true));

  const countMap: Record<number, number> = {};
  for (const row of userCounts) {
    if (row.roomId !== null) {
      countMap[row.roomId] = (countMap[row.roomId] ?? 0) + 1;
    }
  }

  const result = rooms.map((r) => ({
    id: r.id,
    name: r.name,
    type: r.type,
    description: r.description,
    emoji: r.emoji,
    color: r.color,
    maxCapacity: r.maxCapacity,
    userCount: countMap[r.id] ?? 0,
    positionX: r.positionX,
    positionY: r.positionY,
    positionZ: r.positionZ,
    requiresApproval: r.requiresApproval,
  }));

  res.json(ListRoomsResponse.parse(result));
});

router.get("/rooms/:roomId/users", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.roomId) ? req.params.roomId[0] : req.params.roomId;
  const parsed = GetRoomUsersParams.safeParse({ roomId: parseInt(rawId, 10) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid roomId" });
    return;
  }

  const users = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.currentRoomId, parsed.data.roomId));

  res.json(GetRoomUsersResponse.parse(users.map(mapUser)));
});

export { router as roomsRouter };
