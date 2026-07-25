import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { roomsTable } from "./rooms";

export const entryRequestsTable = pgTable("entry_requests", {
  id: serial("id").primaryKey(),
  roomId: integer("room_id")
    .notNull()
    .references(() => roomsTable.id),
  userId: integer("user_id")
    .notNull()
    .references(() => usersTable.id),
  status: text("status").notNull().default("pending"), // pending | approved | rejected
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertEntryRequestSchema = createInsertSchema(entryRequestsTable).omit({
  id: true,
  createdAt: true,
  status: true,
});
export type InsertEntryRequest = z.infer<typeof insertEntryRequestSchema>;
export type EntryRequest = typeof entryRequestsTable.$inferSelect;
