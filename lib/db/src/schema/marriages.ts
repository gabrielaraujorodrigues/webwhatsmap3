import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const marriagesTable = pgTable("marriages", {
  id: serial("id").primaryKey(),
  proposerId: integer("proposer_id")
    .notNull()
    .references(() => usersTable.id),
  proposedToId: integer("proposed_to_id")
    .notNull()
    .references(() => usersTable.id),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertMarriageSchema = createInsertSchema(marriagesTable).omit({
  id: true,
  createdAt: true,
});
export type InsertMarriage = z.infer<typeof insertMarriageSchema>;
export type Marriage = typeof marriagesTable.$inferSelect;
