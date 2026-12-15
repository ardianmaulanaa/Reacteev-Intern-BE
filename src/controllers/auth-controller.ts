import type { Context } from "hono";

import {
  AuthServiceError,
  registerUser,
  loginUser,
} from "../services/auth-service";

import type { RegisterInput, LoginInput } from "../validators/auth-validators";

import { setCookie } from "hono/cookie";

import {
  createSession,
  SESSION_DURATION_SECONDS,
} from "../services/session-service";

// =====================================
// 1. REGISTRATION CONTROLLER
// =====================================
//email sama error
// error sistem handle by middleware
export async function registerController(c: Context, body: RegisterInput) {
  try {
    const user = await registerUser(body);

    return c.json(
      {
        success: true,
        message: "Registrasi berhasil",
        data: user,
      },
      201,
    );
  } catch (error) {
    if (error instanceof AuthServiceError) {
      return c.json({ success: false, message: error.message }, error.status);
    }

    console.error("[REGISTER ERROR]", error);

    return c.json(
      {
        success: false,
        message: "Terjadi kesalahan saat registrasi",
      },
      500,
    );
  }
}

// =====================================
// 2. LOGIN CONTROLLER
// =====================================

export async function loginController(c: Context, body: LoginInput) {
  try {
    const user = await loginUser(body);

    if (!user) {
      return c.json(
        {
          success: false,
          message: "Email atau password salah",
        },
        401,
      );
    }

    // 1. Buat session token
    const token = await createSession(user.id);

    // 2. Simpan token ke HTTP-only cookie
    setCookie(c, "session", token, {
      httpOnly: true,
      path: "/",
      maxAge: SESSION_DURATION_SECONDS,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });
    return c.json(
      {
        success: true,
        message: "Login berhasil",
        data: {
          user,
        },
      },
      200,
    );
  } catch (error) {
    console.error("[LOGIN ERROR]", error);

    return c.json(
      {
        success: false,
        message: "Terjadi kesalahan saat login",
      },
      500,
    );
  }
}
