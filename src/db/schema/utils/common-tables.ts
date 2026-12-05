import { integer, uuid } from "drizzle-orm/pg-core";

// =====================================
// IDENTIFIER
// =====================================

export const identifier = () => ({
  // Internal Primary Key
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),

  // Public Identifier (UUID)
  publicId: uuid("public_id").defaultRandom().notNull().unique(),
});
