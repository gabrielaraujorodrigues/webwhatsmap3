import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, entryRequestsTable, usersTable } from "@workspace/db";
import {
  ListEntryRequestsParams,
  CreateEntryRequestParams,
  CreateEntryRequestBody,
  RespondEntryRequestParams,
  RespondEntryRequestBody,
  ListEntryRequestsResponse,
  CreateEntryRequestResponse,
  RespondEntryRequestResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function mapEntryRequest(er: typeof entryRequestsTable.$inferSelect) {
  const user = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, er.userId))
    .limit(1);

  return {
    id: er.id,
    roomId: er.roomId,
    userId: er.userId,
    userName: user[0]?.displayName ?? "Unknown",
    userNumber: user[0]?.whatsappNumber ?? "",
    avatarConfig: (user[0]?.avatarConfig ?? {}) as object,
    status: er.status,
    createdAt: er.createdAt.toISOString(),
  };
}

router.get("/entry-requests/:roomId", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.roomId) ? req.params.roomId[0] : req.params.roomId;
  const parsed = ListEntryRequestsParams.safeParse({ roomId: parseInt(rawId, 10) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid roomId" });
    return;
  }

  const pending = await db
    .select()
    .from(entryRequestsTable)
    .where(eq(entryRequestsTable.roomId, parsed.data.roomId));

  const result = await Promise.all(pending.map(mapEntryRequest));
  res.json(ListEntryRequestsResponse.parse(result));
});

router.post("/entry-requests/:roomId", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.roomId) ? req.params.roomId[0] : req.params.roomId;
  const paramsP = CreateEntryRequestParams.safeParse({ roomId: parseInt(rawId, 10) });
  if (!paramsP.success) {
    res.status(400).json({ error: "Invalid roomId" });
    return;
  }

  const bodyP = CreateEntryRequestBody.safeParse(req.body);
  if (!bodyP.success) {
    res.status(400).json({ error: bodyP.error.message });
    return;
  }

  const [er] = await db
    .insert(entryRequestsTable)
    .values({
      roomId: paramsP.data.roomId,
      userId: bodyP.data.userId,
    })
    .returning();

  res.status(201).json(CreateEntryRequestResponse.parse(await mapEntryRequest(er)));
});

router.patch("/entry-requests/:roomId/:requestId", async (req, res): Promise<void> => {
  const rawRoomId = Array.isArray(req.params.roomId)
    ? req.params.roomId[0]
    : req.params.roomId;
  const rawReqId = Array.isArray(req.params.requestId)
    ? req.params.requestId[0]
    : req.params.requestId;

  const paramsP = RespondEntryRequestParams.safeParse({
    roomId: parseInt(rawRoomId, 10),
    requestId: parseInt(rawReqId, 10),
  });
  if (!paramsP.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }

  const bodyP = RespondEntryRequestBody.safeParse(req.body);
  if (!bodyP.success) {
    res.status(400).json({ error: bodyP.error.message });
    return;
  }

  const [er] = await db
    .update(entryRequestsTable)
    .set({ status: bodyP.data.status })
    .where(eq(entryRequestsTable.id, paramsP.data.requestId))
    .returning();

  if (!er) {
    res.status(404).json({ error: "Entry request not found" });
    return;
  }

  if (bodyP.data.status === "approved") {
    await db
      .update(usersTable)
      .set({ currentRoomId: paramsP.data.roomId })
      .where(eq(usersTable.id, er.userId));
  }

  res.json(RespondEntryRequestResponse.parse(await mapEntryRequest(er)));
});

export { router as entryRouter };
