import { eq } from "drizzle-orm";

import { db } from "../db";
import { users, studentProfiles } from "../db/schema";

import { hashPassword, verifyPassword } from "../lib/password";

import type { RegisterInput, LoginInput } from "../validators/auth-validators";

// =====================================
// 1. CUSTOM AUTH ERROR
// =====================================

export class AuthServiceError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "AuthServiceError";
  }
}

// =====================================
// 2. PUBLIC USER TYPE
// =====================================

export type PublicUser = {
  id: number;
  first_name: string;
  email: string;
  role: "admin" | "operator" | "student";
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
          role: "student",
        })
        .returning({
          id: users.id,
          first_name: users.first_name,
          email: users.email,
          role: users.role,
        });

      if (!user || user.email === null) {
        throw new AuthServiceError(400, "Gagal membuat akun pengguna");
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
      cause?: {
        code?: string;
        errno?: string;
      };
    };

    const errorCode =
      dbError.code ??
      dbError.errno ??
      dbError.cause?.code ??
      dbError.cause?.errno;

    if (errorCode === "23505") {
      throw new AuthServiceError(409, "Email atau NISN sudah terdaftar");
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
