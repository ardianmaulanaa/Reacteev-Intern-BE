import { createMiddleware } from "hono/factory";
import { getCookie } from "hono/cookie";
import { eq } from "drizzle-orm";

import { db } from "../db";
import { users } from "../db/schema";
import { getSession } from "../services/session-service";
import type { UserRole } from "../services/auth-service";

export type AuthUser = {
  id: number;
  role: UserRole;
};

export type AuthEnv = {
  Variables: {
    user: AuthUser;
  };
};

export const sessionAuthMiddleware = createMiddleware<AuthEnv>(
  async (c, next) => {
    // 1. Ambil token dari cookie
    const token = getCookie(c, "session");

    if (!token) {
      return c.json(
        {
          success: false,
          message: "Anda belum login",
        },
        401,
      );
    }

    try {
      // 2. Validasi session
      const session = await getSession(token);

      if (!session) {
        return c.json(
          {
            success: false,
            message: "Session tidak valid atau kedaluwarsa",
          },
          401,
        );
      }

      // 3. Ambil user dan role dari database
      const [user] = await db
        .select({
          id: users.id,
          role: users.role,
        })
        .from(users)
        .where(eq(users.id, session.userId))
        .limit(1);

      if (!user) {
        return c.json(
          {
            success: false,
            message: "Pengguna tidak ditemukan",
          },
          401,
        );
      }

      // 4. Simpan user ke context
      c.set("user", user);
    } catch (error) {
      console.error("[SESSION AUTH ERROR]", error);

      return c.json(
        {
          success: false,
          message: "Terjadi kesalahan pada server",
        },
        500,
      );
    }

    // 5. Lanjutkan request
    await next();
  },
);
