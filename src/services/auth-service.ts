import { eq } from "drizzle-orm";
import type { ContentfulStatusCode } from "hono/utils/http-status";

import { db } from "../db";
import { users, studentProfiles } from "../db/schema";

import { hashPassword, verifyPassword } from "../lib/password";

import type { RegisterInput, LoginInput } from "../validators/auth-validators";

// =====================================
// 1. CUSTOM AUTH ERROR
// =====================================

export class AuthServiceError extends Error {
  constructor(
    public status: ContentfulStatusCode,
    message: string,
  ) {
    super(message);
    this.name = "AuthServiceError";
  }
}

// =====================================
// 2. PUBLIC USER TYPE
// =====================================

export type UserRole = (typeof users.$inferSelect)["role"];

export type PublicUser = {
  id: number;
  first_name: string;
  email: string;
  role: UserRole;
};
// =====================================
// 3. REGISTER USER
// =====================================

export async function registerUser(input: RegisterInput): Promise<PublicUser> {
  try {
    // A. Hash password sebelum disimpan
    const passwordHash = await hashPassword(input.password);

    // B. Simpan user dan profil siswa dalam satu transaksi
    const newUser = await db.transaction(async (tx) => {
      // Insert ke tabel users
      const [user] = await tx
        .insert(users)
        .values({
          first_name: input.first_name,
          email: input.email,
          password_hash: passwordHash,
          role: "user",
        })
        .returning({
          id: users.id,
          first_name: users.first_name,
          email: users.email,
          role: users.role,
        });

      if (!user || user.email === null) {
        throw new AuthServiceError(500, "Gagal membuat akun pengguna");
      }

      // Insert ke tabel student_profiles
      await tx.insert(studentProfiles).values({
        user_id: user.id,
        nisn: input.nisn,
        age: input.age,
        jurusan: input.jurusan,
      });

      return {
        id: user.id,
        first_name: user.first_name,
        email: user.email,
        role: user.role,
      };
    });

    return newUser;
  } catch (error) {
    // PostgreSQL unique constraint violation
    const dbError = error as {
      code?: string;
      errno?: string;
      constraint?: string;
      cause?: {
        code?: string;
        errno?: string;
        constraint?: string;
      };
    };

    // Bun uses a generic code and stores the PostgreSQL SQLSTATE in errno.
    const uniqueViolation = [dbError, dbError?.cause].find(
      (cause) => cause?.code === "23505" || cause?.errno === "23505",
    );

    if (uniqueViolation) {
      const message =
        uniqueViolation.constraint === "student_profiles_nisn_unique"
          ? "NISN sudah terdaftar"
          : uniqueViolation.constraint === "users_email_unique"
            ? "Email sudah terdaftar"
            : "Email atau NISN sudah terdaftar";
      throw new AuthServiceError(409, message);
    }

    throw error;
  }
}

// =====================================
// 4. LOGIN USER
// =====================================

export async function loginUser(input: LoginInput): Promise<PublicUser | null> {
  // A. Cari user berdasarkan email
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, input.email))
    .limit(1);

  // B. Akun lama tanpa kredensial belum dapat login
  if (!user || user.email === null || user.password_hash === null) {
    return null;
  }

  // C. Verifikasi password
  const isPasswordValid = await verifyPassword(
    input.password,
    user.password_hash,
  );

  // D. Jika password salah
  if (!isPasswordValid) {
    return null;
  }

  // E. Kembalikan data aman tanpa password_hash
  return {
    id: user.id,
    first_name: user.first_name,
    email: user.email,
    role: user.role,
  };
}
