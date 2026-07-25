import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, invitesTable, usersTable, roomsTable } from "@workspace/db";
import {
  CreateInviteBody,
  UpdateInviteParams,
  UpdateInviteBody,
  CreateInviteResponse,
  UpdateInviteResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/invites", async (req, res): Promise<void> => {
  const parsed = CreateInviteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const fromUser = await db
    .select({ displayName: usersTable.displayName })
    .from(usersTable)
    .where(eq(usersTable.id, parsed.data.fromUserId))
    .limit(1);

  const room = await db
    .select({ name: roomsTable.name })
    .from(roomsTable)
    .where(eq(roomsTable.id, parsed.data.roomId))
    .limit(1);

  if (fromUser.length === 0 || room.length === 0) {
    res.status(404).json({ error: "User or room not found" });
    return;
  }

  const [invite] = await db
    .insert(invitesTable)
    .values({
      fromUserId: parsed.data.fromUserId,
      toUserId: parsed.data.toUserId,
      roomId: parsed.data.roomId,
      status: "pending",
    })
    .returning();

  const result = {
    id: invite.id,
    fromUserId: invite.fromUserId,
    toUserId: invite.toUserId,
    roomId: invite.roomId,
    status: invite.status,
    fromUserName: fromUser[0].displayName,
    roomName: room[0].name,
    createdAt: invite.createdAt.toISOString(),
  };

  res.status(201).json(CreateInviteResponse.parse(result));
});

router.patch("/invites/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const paramsP = UpdateInviteParams.safeParse({ id: parseInt(rawId, 10) });
  if (!paramsP.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const bodyP = UpdateInviteBody.safeParse(req.body);
  if (!bodyP.success) {
    res.status(400).json({ error: bodyP.error.message });
    return;
  }

  const [invite] = await db
    .update(invitesTable)
    .set({ status: bodyP.data.status })
    .where(eq(invitesTable.id, paramsP.data.id))
    .returning();

  if (!invite) {
    res.status(404).json({ error: "Invite not found" });
    return;
  }

  const fromUser = await db
    .select({ displayName: usersTable.displayName })
    .from(usersTable)
    .where(eq(usersTable.id, invite.fromUserId))
    .limit(1);

  const room = await db
    .select({ name: roomsTable.name })
    .from(roomsTable)
    .where(eq(roomsTable.id, invite.roomId))
    .limit(1);

  const result = {
    id: invite.id,
    fromUserId: invite.fromUserId,
    toUserId: invite.toUserId,
    roomId: invite.roomId,
    status: invite.status,
    fromUserName: fromUser[0]?.displayName ?? "Unknown",
    roomName: room[0]?.name ?? "Unknown",
    createdAt: invite.createdAt.toISOString(),
  };

  res.json(UpdateInviteResponse.parse(result));
});

export { router as invitesRouter };
