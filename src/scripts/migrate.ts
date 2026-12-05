import "dotenv/config";
import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error("[MIGRATION ERROR] DATABASE_URL belum tersedia.");
  process.exit(1);
}

const client = postgres(databaseUrl, { max: 1, connect_timeout: 5 });

try {
  const [database] = await client`SELECT current_database() AS name`;
  console.log(`[MIGRATION] Menerapkan migrasi pada database ${database.name}...`);

  await migrate(drizzle(client), {
    migrationsFolder: fileURLToPath(new URL("../../drizzle/", import.meta.url)),
  });

  const columns = await client<{ column_name: string }[]>`
    SELECT column_name FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'sessions'
  `;
  const names = new Set(columns.map((column) => column.column_name));
  const missing = [
    "id", "public_id", "user_id", "token_hash", "expires_at", "created_at",
  ].filter((name) => !names.has(name));

  if (missing.length > 0) {
    throw new Error(
      `Schema sessions belum lengkap: ${missing.join(", ")}. ` +
      "Periksa DATABASE_URL dan riwayat drizzle.__drizzle_migrations; " +
      "jangan menghapus riwayat migrasi.",
    );
  }

  console.log("[MIGRATION] Selesai. Seluruh kolom tabel sessions tersedia.");
} catch (error) {
  // Log the underlying database error, without SQL parameters or credentials.
  const outer = error as Error & { cause?: Error; code?: string };
  const cause = (outer.cause ?? outer) as Error & { code?: string };
  console.error(`[MIGRATION ERROR] ${cause.code ?? "FAILED"}: ${cause.message || "Koneksi database gagal."}`);
  if (["ECONNREFUSED", "CONNECT_TIMEOUT", "ENOTFOUND", "EACCES", "EPERM"].includes(cause.code ?? "")) {
    console.error("Pastikan PostgreSQL berjalan dan host/port DATABASE_URL dapat diakses dari terminal ini.");
  }
  process.exitCode = 1;
} finally {
  await client.end({ timeout: 5 });
}
