import { createMiddleware } from "hono/factory";

import type { UserRole } from "../services/auth-service";
import type { AuthEnv } from "./session-auth-middleware";

export const requireRole = (...roles: UserRole[]) => {
  return createMiddleware<AuthEnv>(async (c, next) => {
    // 1. Ambil user dari context
    const user = c.get("user");

    // 2. Pastikan sudah terautentikasi
    if (!user) {
      return c.json(
        {
          success: false,
          message: "Anda belum login",
        },
        401,
      );
    }

    // 3. Periksa hak akses
    if (!roles.includes(user.role)) {
      return c.json(
        {
          success: false,
          message: "Anda tidak memiliki izin akses",
        },
        403,
      );
    }

    // 4. Lanjutkan request
    await next();
  });
};
