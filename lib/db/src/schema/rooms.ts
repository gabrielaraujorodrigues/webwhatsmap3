import { pgTable, serial, text, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const roomsTable = pgTable("rooms", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(),
  description: text("description").notNull(),
  emoji: text("emoji").notNull(),
  color: text("color").notNull(),
  maxCapacity: integer("max_capacity").notNull().default(50),
  positionX: integer("position_x").notNull().default(0),
  positionY: integer("position_y").notNull().default(0),
  positionZ: integer("position_z").notNull().default(0),
  requiresApproval: boolean("requires_approval").notNull().default(false),
});

export const insertRoomSchema = createInsertSchema(roomsTable).omit({
  id: true,
});
export type InsertRoom = z.infer<typeof insertRoomSchema>;
export type Room = typeof roomsTable.$inferSelect;
