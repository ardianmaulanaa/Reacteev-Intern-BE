import { Hono } from "hono";
import { cors } from "hono/cors";
import auth from "./routes/auth";

import files from "./routes/files-routes";

import {
  validateBody,
  validateQuery,
  validateParam,
  requireJson,
  errorHandler,
  notFoundHandler,
} from "./validators/ppdb-validator";

const app = new Hono();

// =====================================
// 1. CORS CONFIGURATION
// =====================================

app.use(
  "*",
  cors({
    origin: ["http://localhost:3000", "http://127.0.0.1:3000"],
    credentials: true,
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
  }),
);

// =====================================
// 2. GLOBAL ERROR HANDLING
// =====================================

app.onError(errorHandler);
app.notFound(notFoundHandler);

// =====================================
// 3. FILES ROUTES
// =====================================

app.route("/files", files);
app.route("/auth", auth);

// =====================================
// 4. HEALTH CHECK
// =====================================

app.get("/", (c) => {
  return c.json({
    success: true,
    message: "API PPDB Telkom berjalan",
  });
});

// =====================================
// 5. REGISTRATION PPDB
// =====================================

app.post(
  "/api/ppdb/:kodeSekolah/daftar",

  validateParam,
  validateQuery,
  requireJson,
  validateBody,

  (c) => {
    const params = c.req.valid("param");
    const query = c.req.valid("query");
    const body = c.req.valid("json");

    const uidPendaftaran = crypto.randomUUID();

    return c.json(
      {
        success: true,
        message: "Data PPDB berhasil divalidasi",
        data: {
          uidPendaftaran,
          kodeSekolah: params.kodeSekolah,
          jalur: query.jalur,
          siswa: body,
        },
      },
      200,
    );
  },
);

// =====================================
// 6. EXPORT SERVER
// =====================================

export default {
  port: 4000,
  fetch: app.fetch,
};
