import { pgTable, integer, varchar, timestamp } from "drizzle-orm/pg-core";

import { users } from "./users-schema";

import { identifier } from "./utils/common-tables";

export const studentProfiles = pgTable("student_profiles", {
  ...identifier(),

  user_id: integer()
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),

  nisn: varchar({ length: 10 }).notNull().unique(),

  age: integer().notNull(),

  jurusan: varchar({ length: 20 }).notNull(),

  created_at: timestamp().defaultNow().notNull(),
});
