import { createHash, randomBytes } from "node:crypto";
import { eq, and, gt } from "drizzle-orm";

import { db } from "../db";
import { sessions } from "../db/schema";

// =====================================
// SESSION CONFIGURATION
// =====================================

// Masa berlaku session: 1 menit
export const SESSION_DURATION_SECONDS = 60;

// =====================================
// 1. CREATE SESSION
// =====================================

export async function createSession(userId: number) {
  // Generate token acak
  const token = randomBytes(32).toString("hex");

  // Hash token sebelum disimpan
  const tokenHash = createHash("sha256").update(token).digest("hex");

  // Tentukan waktu kedaluwarsa
  const expiresAt = new Date(Date.now() + SESSION_DURATION_SECONDS * 1000);

  // Simpan session ke database
  await db.insert(sessions).values({
    userId,
    tokenHash,
    expiresAt,
  });

  // Kembalikan token asli
  return token;
}

// =====================================
// 2. GET / VALIDATE SESSION
// =====================================

export async function getSession(token: string) {
  const tokenHash = createHash("sha256").update(token).digest("hex");

  const [session] = await db
    .select({
      id: sessions.id,
      userId: sessions.userId,
      expiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .where(
      and(
        eq(sessions.tokenHash, tokenHash),
        gt(sessions.expiresAt, new Date()),
      ),
    )
    .limit(1);

  return session ?? null;
}

// =====================================
// 3. DELETE ONE SESSION
// =====================================

export async function deleteSession(token: string) {
  const tokenHash = createHash("sha256").update(token).digest("hex");

  await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
}

// =====================================
// 4. DELETE ALL USER SESSIONS
// =====================================

export async function deleteAllUserSessions(userId: number) {
  await db.delete(sessions).where(eq(sessions.userId, userId));
}
