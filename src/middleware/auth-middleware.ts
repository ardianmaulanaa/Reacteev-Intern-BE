import { createMiddleware } from "hono/factory";
import { verify } from "hono/jwt";

// Data yang disimpan dalam JWT
type JwtPayload = {
  sub: string;
  email?: string;
  role?: string;
  exp?: number;
  iat?: number;
};

type AuthEnv = {
  Variables: {
    jwtPayload: JwtPayload;
  };
};

// =====================================
// AUTHENTICATION MIDDLEWARE
// =====================================

export const authMiddleware = createMiddleware<AuthEnv>(async (c, next) => {
  // 1. Ambil Authorization Header
  const authorization = c.req.header("Authorization");

  if (!authorization) {
    return c.json(
      {
        success: false,
        message: "Token tidak ditemukan",
      },
      401,
    );
  }

  // 2. Periksa format Bearer Token
  const match = authorization.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    return c.json(
      {
        success: false,
        message: "Format token tidak valid",
      },
      401,
    );
  }

  const token = match[1];

  // 3. Ambil JWT Secret
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    console.error("JWT_SECRET belum dikonfigurasi");

    return c.json(
      {
        success: false,
        message: "Konfigurasi autentikasi server bermasalah",
      },
      500,
    );
  }

  try {
    // 4. Verifikasi JWT
    const payload = await verify(token, secret, "HS256");

    // 5. Pastikan token memiliki subject
    if (typeof payload.sub !== "string") {
      return c.json(
        {
          success: false,
          message: "Payload token tidak valid",
        },
        401,
      );
    }

    // 6. Simpan payload ke Context Hono
    c.set("jwtPayload", {
      sub: payload.sub,
      email: typeof payload.email === "string" ? payload.email : undefined,
      role: typeof payload.role === "string" ? payload.role : undefined,
      exp: typeof payload.exp === "number" ? payload.exp : undefined,
      iat: typeof payload.iat === "number" ? payload.iat : undefined,
    });

    // 7. Lanjutkan ke controller
    await next();
  } catch (error) {
    return c.json(
      {
        success: false,
        message: "Token tidak valid atau sudah kedaluwarsa",
      },
      401,
    );
  }
});
