import { Hono } from "hono";

import { validateRegister, validateLogin } from "../validators/auth-validators";

import {
  registerController,
  loginController,
} from "../controllers/auth-controller";

const auth = new Hono();

// POST /auth/register
auth.post("/register", validateRegister, (c) =>
  registerController(c, c.req.valid("json")),
);

// POST /auth/login
auth.post("/login", validateLogin, (c) =>
  loginController(c, c.req.valid("json")),
);

export default auth;
