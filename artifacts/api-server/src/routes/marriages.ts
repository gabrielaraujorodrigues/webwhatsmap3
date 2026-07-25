import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, marriagesTable, usersTable } from "@workspace/db";
import {
  CreateMarriageBody,
  UpdateMarriageParams,
  UpdateMarriageBody,
  ListMarriagesResponse,
  CreateMarriageResponse,
  UpdateMarriageResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/marriages", async (req, res): Promise<void> => {
  const marriages = await db.select().from(marriagesTable);

  const userIds = new Set(marriages.flatMap((m) => [m.proposerId, m.proposedToId]));
  const users = await db
    .select({ id: usersTable.id, displayName: usersTable.displayName })
    .from(usersTable)
    .where(eq(usersTable.id, [...userIds][0] ?? 0));

  // Simpler: fetch all users for name lookup
  const allUsers = await db
    .select({ id: usersTable.id, displayName: usersTable.displayName })
    .from(usersTable);
  const userMap = new Map(allUsers.map((u) => [u.id, u.displayName]));

  const result = marriages.map((m) => ({
    id: m.id,
    proposerId: m.proposerId,
    proposedToId: m.proposedToId,
    status: m.status,
    proposerName: userMap.get(m.proposerId) ?? "Unknown",
    proposedToName: userMap.get(m.proposedToId) ?? "Unknown",
    createdAt: m.createdAt.toISOString(),
  }));

  res.json(ListMarriagesResponse.parse(result));
});

router.post("/marriages", async (req, res): Promise<void> => {
  const parsed = CreateMarriageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const allUsers = await db
    .select({ id: usersTable.id, displayName: usersTable.displayName })
    .from(usersTable);
  const userMap = new Map(allUsers.map((u) => [u.id, u.displayName]));

  const [marriage] = await db
    .insert(marriagesTable)
    .values({
      proposerId: parsed.data.proposerId,
      proposedToId: parsed.data.proposedToId,
      status: "pending",
    })
    .returning();

  const result = {
    id: marriage.id,
    proposerId: marriage.proposerId,
    proposedToId: marriage.proposedToId,
    status: marriage.status,
    proposerName: userMap.get(marriage.proposerId) ?? "Unknown",
    proposedToName: userMap.get(marriage.proposedToId) ?? "Unknown",
    createdAt: marriage.createdAt.toISOString(),
  };

  res.status(201).json(CreateMarriageResponse.parse(result));
});

router.patch("/marriages/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const paramsP = UpdateMarriageParams.safeParse({ id: parseInt(rawId, 10) });
  if (!paramsP.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const bodyP = UpdateMarriageBody.safeParse(req.body);
  if (!bodyP.success) {
    res.status(400).json({ error: bodyP.error.message });
    return;
  }

  const [marriage] = await db
    .update(marriagesTable)
    .set({ status: bodyP.data.status })
    .where(eq(marriagesTable.id, paramsP.data.id))
    .returning();

  if (!marriage) {
    res.status(404).json({ error: "Marriage not found" });
    return;
  }

  if (bodyP.data.status === "accepted") {
    await db
      .update(usersTable)
      .set({ marriedToId: marriage.proposedToId })
      .where(eq(usersTable.id, marriage.proposerId));
    await db
      .update(usersTable)
      .set({ marriedToId: marriage.proposerId })
      .where(eq(usersTable.id, marriage.proposedToId));
  }

  const allUsers = await db
    .select({ id: usersTable.id, displayName: usersTable.displayName })
    .from(usersTable);
  const userMap = new Map(allUsers.map((u) => [u.id, u.displayName]));

  const result = {
    id: marriage.id,
    proposerId: marriage.proposerId,
    proposedToId: marriage.proposedToId,
    status: marriage.status,
    proposerName: userMap.get(marriage.proposerId) ?? "Unknown",
    proposedToName: userMap.get(marriage.proposedToId) ?? "Unknown",
    createdAt: marriage.createdAt.toISOString(),
  };

  res.json(UpdateMarriageResponse.parse(result));
});

export { router as marriagesRouter };
