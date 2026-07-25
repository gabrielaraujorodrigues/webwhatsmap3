import { Router, type IRouter } from "express";
import { eq, desc, sql } from "drizzle-orm";
import { db, musicRequestsTable, usersTable } from "@workspace/db";
import {
  GetMusicQueueParams,
  RequestSongParams,
  RequestSongBody,
  VoteSongParams,
  VoteSongBody,
  GetMusicQueueResponse,
  RequestSongResponse,
  VoteSongResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function mapMusicRequest(
  req: typeof musicRequestsTable.$inferSelect,
  userName: string
) {
  return {
    id: req.id,
    roomId: req.roomId,
    userId: req.userId,
    userName,
    songTitle: req.songTitle,
    songArtist: req.songArtist,
    youtubeUrl: req.youtubeUrl ?? null,
    votes: req.votes,
    status: req.status,
    createdAt: req.createdAt.toISOString(),
  };
}

router.get("/music-requests/:roomId", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.roomId) ? req.params.roomId[0] : req.params.roomId;
  const parsed = GetMusicQueueParams.safeParse({ roomId: parseInt(rawId, 10) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid roomId" });
    return;
  }

  const allUsers = await db
    .select({ id: usersTable.id, displayName: usersTable.displayName })
    .from(usersTable);
  const userMap = new Map(allUsers.map((u) => [u.id, u.displayName]));

  const nowPlaying = await db
    .select()
    .from(musicRequestsTable)
    .where(eq(musicRequestsTable.roomId, parsed.data.roomId))
    .orderBy(desc(musicRequestsTable.votes), musicRequestsTable.createdAt)
    .limit(1);

  const playing =
    nowPlaying[0]?.status === "playing"
      ? mapMusicRequest(nowPlaying[0], userMap.get(nowPlaying[0].userId) ?? "Unknown")
      : undefined;

  const queue = await db
    .select()
    .from(musicRequestsTable)
    .where(eq(musicRequestsTable.roomId, parsed.data.roomId))
    .orderBy(desc(musicRequestsTable.votes), musicRequestsTable.createdAt);

  const queueMapped = queue
    .filter((r) => r.status === "queued")
    .map((r) => mapMusicRequest(r, userMap.get(r.userId) ?? "Unknown"));

  const result: {
    nowPlaying?: ReturnType<typeof mapMusicRequest>;
    queue: ReturnType<typeof mapMusicRequest>[];
  } = {
    queue: queueMapped,
  };
  if (playing) result.nowPlaying = playing;

  res.json(GetMusicQueueResponse.parse(result));
});

router.post("/music-requests/:roomId", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.roomId) ? req.params.roomId[0] : req.params.roomId;
  const paramsP = RequestSongParams.safeParse({ roomId: parseInt(rawId, 10) });
  if (!paramsP.success) {
    res.status(400).json({ error: "Invalid roomId" });
    return;
  }

  const bodyP = RequestSongBody.safeParse(req.body);
  if (!bodyP.success) {
    res.status(400).json({ error: bodyP.error.message });
    return;
  }

  const user = await db
    .select({ displayName: usersTable.displayName })
    .from(usersTable)
    .where(eq(usersTable.id, bodyP.data.userId))
    .limit(1);

  const [mr] = await db
    .insert(musicRequestsTable)
    .values({
      roomId: paramsP.data.roomId,
      userId: bodyP.data.userId,
      songTitle: bodyP.data.songTitle,
      songArtist: bodyP.data.songArtist,
      youtubeUrl: bodyP.data.youtubeUrl ?? null,
    })
    .returning();

  res
    .status(201)
    .json(RequestSongResponse.parse(mapMusicRequest(mr, user[0]?.displayName ?? "Unknown")));
});

router.post("/music-requests/:roomId/:requestId/vote", async (req, res): Promise<void> => {
  const rawRoomId = Array.isArray(req.params.roomId)
    ? req.params.roomId[0]
    : req.params.roomId;
  const rawReqId = Array.isArray(req.params.requestId)
    ? req.params.requestId[0]
    : req.params.requestId;
  const paramsP = VoteSongParams.safeParse({
    roomId: parseInt(rawRoomId, 10),
    requestId: parseInt(rawReqId, 10),
  });
  if (!paramsP.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }

  const bodyP = VoteSongBody.safeParse(req.body);
  if (!bodyP.success) {
    res.status(400).json({ error: bodyP.error.message });
    return;
  }

  const [mr] = await db
    .update(musicRequestsTable)
    .set({ votes: sql`${musicRequestsTable.votes} + 1` })
    .where(eq(musicRequestsTable.id, paramsP.data.requestId))
    .returning();

  if (!mr) {
    res.status(404).json({ error: "Music request not found" });
    return;
  }

  const user = await db
    .select({ displayName: usersTable.displayName })
    .from(usersTable)
    .where(eq(usersTable.id, mr.userId))
    .limit(1);

  res.json(VoteSongResponse.parse(mapMusicRequest(mr, user[0]?.displayName ?? "Unknown")));
});

export { router as musicRouter };
