import { Hono } from "hono";

import { validateRegister, validateLogin } from "../validators/auth-validators";

import {
  registerController,
  loginController,
} from "../controllers/auth-controller";

import {
  sessionAuthMiddleware,
  type AuthEnv,
} from "../middleware/session-auth-middleware";

const auth = new Hono<AuthEnv>();

auth.post("/register", validateRegister, (c) =>
  registerController(c, c.req.valid("json")),
);

// POST /auth/login
auth.post("/login", validateLogin, (c) =>
  loginController(c, c.req.valid("json")),
);

// GET /auth/me
auth.get("/me", sessionAuthMiddleware, (c) => {
  const user = c.get("user");

  c.header("Cache-Control", "no-store");

  return c.json(
    {
      success: true,
      message: "Data pengguna berhasil diambil",
      data: user,
    },
    200,
  );
});

export default auth;
