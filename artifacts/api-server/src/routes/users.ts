import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import {
  CreateUserBody,
  GetUserParams,
  UpdateUserParams,
  UpdateUserBody,
  ListUsersResponse,
  GetUserResponse,
  CreateUserResponse,
  UpdateUserResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/users", async (req, res): Promise<void> => {
  const users = await db.select().from(usersTable).orderBy(usersTable.id);
  res.json(ListUsersResponse.parse(users.map(mapUser)));
});

router.post("/users", async (req, res): Promise<void> => {
  const parsed = CreateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { whatsappName, whatsappNumber, savedContactName, groupId } = parsed.data;
  const displayName = savedContactName ?? whatsappName;

  const existing = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.whatsappNumber, whatsappNumber))
    .limit(1);

  if (existing.length > 0) {
    const user = await db
      .update(usersTable)
      .set({ whatsappName, displayName, isOnline: true, groupId: groupId ?? existing[0].groupId })
      .where(eq(usersTable.id, existing[0].id))
      .returning();
    res.status(200).json(CreateUserResponse.parse(mapUser(user[0])));
    return;
  }

  const defaultAvatar = {
    skinTone: 2,
    hairStyle: 1,
    hairColor: "#3B2314",
    eyeStyle: 1,
    outfitColor: "#25D366",
    gender: "other",
    accessories: [],
    avatarStyle: "lorelei",
    frameColor: "#25D366",
  };

  const [user] = await db
    .insert(usersTable)
    .values({
      whatsappName,
      whatsappNumber,
      displayName,
      avatarConfig: defaultAvatar,
      isOnline: true,
      groupId: groupId ?? null,
    })
    .returning();

  res.status(201).json(CreateUserResponse.parse(mapUser(user)));
});

router.get("/users/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsed = GetUserParams.safeParse({ id: parseInt(rawId, 10) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const user = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, parsed.data.id))
    .limit(1);

  if (user.length === 0) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json(GetUserResponse.parse(mapUser(user[0])));
});

router.patch("/users/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const paramsP = UpdateUserParams.safeParse({ id: parseInt(rawId, 10) });
  if (!paramsP.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const bodyP = UpdateUserBody.safeParse(req.body);
  if (!bodyP.success) {
    res.status(400).json({ error: bodyP.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (bodyP.data.displayName !== undefined) updateData.displayName = bodyP.data.displayName;
  if (bodyP.data.avatarConfig !== undefined) updateData.avatarConfig = bodyP.data.avatarConfig;

  const [user] = await db
    .update(usersTable)
    .set(updateData)
    .where(eq(usersTable.id, paramsP.data.id))
    .returning();

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json(UpdateUserResponse.parse(mapUser(user)));
});

export function mapUser(u: typeof usersTable.$inferSelect) {
  return {
    id: u.id,
    whatsappName: u.whatsappName,
    whatsappNumber: u.whatsappNumber,
    displayName: u.displayName,
    avatarConfig: u.avatarConfig as {
      skinTone: number;
      hairStyle: number;
      hairColor: string;
      eyeStyle: number;
      outfitColor: string;
      gender: string;
      accessories: string[];
      avatarStyle?: string;
      frameColor?: string;
    },
    currentRoomId: u.currentRoomId ?? null,
    marriedToId: u.marriedToId ?? null,
    isOnline: u.isOnline,
    groupId: u.groupId ?? null,
    createdAt: u.createdAt.toISOString(),
  };
}

export { router as usersRouter };
