import {
  pgTable,
  varchar,
  integer,
  timestamp,
  pgEnum,
} from "drizzle-orm/pg-core";

import { identifier } from "./utils/common-tables";

// =====================================
// USER ROLE
// =====================================

export const userRoleEnum = pgEnum("user_role", ["admin", "user"]);

// =====================================
// USERS TABLE
// =====================================

export const users = pgTable("users", {
  ...identifier(),

  first_name: varchar("first_name", {
    length: 100,
  }).notNull(),

  email: varchar("email", {
    length: 255,
  }).unique(),

  password_hash: varchar("password_hash", {
    length: 255,
  }),

  // Hak akses
  role: userRoleEnum().notNull().default("user"),

  // Legacy columns
  nim: varchar("nim", {
    length: 20,
  }),

  age: integer("age"),

  created_at: timestamp("created_at").defaultNow().notNull(),

  updated_at: timestamp("updated_at").defaultNow().notNull(),
});
