import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  jsonb,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  whatsappName: text("whatsapp_name").notNull(),
  whatsappNumber: text("whatsapp_number").notNull().unique(),
  displayName: text("display_name").notNull(),
  avatarConfig: jsonb("avatar_config").notNull().default({
    skinTone: 2,
    hairStyle: 1,
    hairColor: "#3B2314",
    eyeStyle: 1,
    outfitColor: "#25D366",
    gender: "other",
    accessories: [],
    avatarStyle: "lorelei",
    frameColor: "#25D366",
  }),
  currentRoomId: integer("current_room_id"),
  marriedToId: integer("married_to_id"),
  isOnline: boolean("is_online").notNull().default(false),
  groupId: text("group_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({
  id: true,
  createdAt: true,
});
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;
