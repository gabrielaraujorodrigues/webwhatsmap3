import { pgTable, serial, integer, text, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const gossipRoomsTable = pgTable("gossip_rooms", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  creatorId: integer("creator_id")
    .notNull()
    .references(() => usersTable.id),
  memberIds: jsonb("member_ids").notNull().default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const gossipMessagesTable = pgTable("gossip_messages", {
  id: serial("id").primaryKey(),
  gossipRoomId: integer("gossip_room_id")
    .notNull()
    .references(() => gossipRoomsTable.id),
  userId: integer("user_id")
    .notNull()
    .references(() => usersTable.id),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertGossipRoomSchema = createInsertSchema(gossipRoomsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertGossipRoom = z.infer<typeof insertGossipRoomSchema>;
export type GossipRoom = typeof gossipRoomsTable.$inferSelect;

export const insertGossipMessageSchema = createInsertSchema(gossipMessagesTable).omit({
  id: true,
  createdAt: true,
});
export type InsertGossipMessage = z.infer<typeof insertGossipMessageSchema>;
export type GossipMessage = typeof gossipMessagesTable.$inferSelect;
