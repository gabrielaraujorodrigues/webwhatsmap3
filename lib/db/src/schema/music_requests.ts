import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { roomsTable } from "./rooms";

export const musicRequestsTable = pgTable("music_requests", {
  id: serial("id").primaryKey(),
  roomId: integer("room_id")
    .notNull()
    .references(() => roomsTable.id),
  userId: integer("user_id")
    .notNull()
    .references(() => usersTable.id),
  songTitle: text("song_title").notNull(),
  songArtist: text("song_artist").notNull(),
  youtubeUrl: text("youtube_url"),
  votes: integer("votes").notNull().default(0),
  status: text("status").notNull().default("queued"), // queued | playing | played | skipped
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertMusicRequestSchema = createInsertSchema(musicRequestsTable).omit({
  id: true,
  createdAt: true,
  votes: true,
  status: true,
});
export type InsertMusicRequest = z.infer<typeof insertMusicRequestSchema>;
export type MusicRequest = typeof musicRequestsTable.$inferSelect;
