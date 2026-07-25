import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, messagesTable, usersTable } from "@workspace/db";
import {
  GetRoomMessagesParams,
  SendRoomMessageParams,
  SendRoomMessageBody,
  GetRoomMessagesResponse,
  SendRoomMessageResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/messages/:roomId", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.roomId) ? req.params.roomId[0] : req.params.roomId;
  const parsed = GetRoomMessagesParams.safeParse({ roomId: parseInt(rawId, 10) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid roomId" });
    return;
  }

  const messages = await db
    .select({
      id: messagesTable.id,
      roomId: messagesTable.roomId,
      userId: messagesTable.userId,
      content: messagesTable.content,
      createdAt: messagesTable.createdAt,
      displayName: usersTable.displayName,
      whatsappNumber: usersTable.whatsappNumber,
      avatarConfig: usersTable.avatarConfig,
    })
    .from(messagesTable)
    .innerJoin(usersTable, eq(messagesTable.userId, usersTable.id))
    .where(eq(messagesTable.roomId, parsed.data.roomId))
    .orderBy(desc(messagesTable.createdAt))
    .limit(50);

  const result = messages.map((m) => ({
    id: m.id,
    roomId: m.roomId ?? null,
    userId: m.userId,
    content: m.content,
    userName: m.displayName,
    userNumber: m.whatsappNumber,
    avatarConfig: m.avatarConfig as object,
    createdAt: m.createdAt.toISOString(),
  }));

  res.json(GetRoomMessagesResponse.parse(result.reverse()));
});

router.post("/messages/:roomId", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.roomId) ? req.params.roomId[0] : req.params.roomId;
  const paramsP = SendRoomMessageParams.safeParse({ roomId: parseInt(rawId, 10) });
  if (!paramsP.success) {
    res.status(400).json({ error: "Invalid roomId" });
    return;
  }

  const bodyP = SendRoomMessageBody.safeParse(req.body);
  if (!bodyP.success) {
    res.status(400).json({ error: bodyP.error.message });
    return;
  }

  const user = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, bodyP.data.userId))
    .limit(1);

  if (user.length === 0) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const [message] = await db
    .insert(messagesTable)
    .values({
      roomId: paramsP.data.roomId,
      userId: bodyP.data.userId,
      content: bodyP.data.content,
    })
    .returning();

  const result = {
    id: message.id,
    roomId: message.roomId ?? null,
    userId: message.userId,
    content: message.content,
    userName: user[0].displayName,
    userNumber: user[0].whatsappNumber,
    avatarConfig: user[0].avatarConfig as object,
    createdAt: message.createdAt.toISOString(),
  };

  res.status(201).json(SendRoomMessageResponse.parse(result));
});

export { router as messagesRouter };
