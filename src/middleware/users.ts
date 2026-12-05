import { Hono } from "hono";
import { authMiddleware } from "../middleware/auth-middleware";

const users = new Hono();

// Endpoint yang membutuhkan autentikasi
users.get("/profile", authMiddleware, (c) => {
  const user = c.get("jwtPayload");

  return c.json({
    success: true,
    data: user,
  });
});

export default users;
