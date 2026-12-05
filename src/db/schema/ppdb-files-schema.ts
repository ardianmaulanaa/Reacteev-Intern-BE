import {
  pgTable,
  serial,
  varchar,
  text,
  bigint,
  timestamp,
} from "drizzle-orm/pg-core";

import { identifier } from "./utils/common-tables";

export const ppdbFiles = pgTable("ppdb_files", {
  ...identifier(),

  fileName: varchar("file_name", {
    length: 255,
  }).notNull(),

  objectKey: text("object_key").notNull().unique(),

  mimeType: varchar("mime_type", {
    length: 100,
  }).notNull(),

  fileSize: bigint("file_size", {
    mode: "number",
  }).notNull(),

  createdAt: timestamp("created_at").defaultNow(),

  updatedAt: timestamp("updated_at").defaultNow(),

  deletedAt: timestamp("deleted_at"),
});
