import {
  pgTable,
  integer,
  varchar,
  timestamp,
  index,
} from "drizzle-orm/pg-core";

import { users } from "./users-schema";
import { identifier } from "./utils/common-tables";

// =====================================
// SESSION SCHEMA
// =====================================

export const sessions = pgTable(
  "sessions",
  {
    // ID dan Public ID dari common-tables
    ...identifier(),

    // Relasi ke tabel users
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "cascade",
      }),

    // Hash token session
    tokenHash: varchar("token_hash", {
      length: 64,
    })
      .notNull()
      .unique(),

    // Waktu kedaluwarsa session
    expiresAt: timestamp("expires_at", {
      withTimezone: true,
    }).notNull(),

    // Waktu session dibuat
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)],
);
