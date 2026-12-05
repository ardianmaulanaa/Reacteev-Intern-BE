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

export const userRoleEnum = pgEnum("user_role", [
  "admin",
  "operator",
  "student",
]);

// =====================================
// USERS TABLE
// =====================================

export const users = pgTable("users", {
  // Internal ID dan Public ID
  ...identifier(),

  // Nama pengguna
  first_name: varchar("first_name", {
    length: 100,
  }).notNull(),

  // Kredensial akun
  // Nullable untuk mendukung akun lama
  email: varchar("email", {
    length: 255,
  }).unique(),

  password_hash: varchar("password_hash", {
    length: 255,
  }),

  // Hak akses
  role: userRoleEnum().notNull().default("student"),

  // Legacy columns
  // Dipertahankan agar data lama tidak hilang
  nim: varchar("nim", {
    length: 20,
  }),

  age: integer("age"),

  // Timestamp
  created_at: timestamp("created_at").defaultNow().notNull(),

  updated_at: timestamp("updated_at").defaultNow().notNull(),
});
