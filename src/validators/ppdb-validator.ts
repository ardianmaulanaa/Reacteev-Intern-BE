import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { HTTPException } from "hono/http-exception";

import type { ErrorHandler, NotFoundHandler, MiddlewareHandler } from "hono";

// =====================================
// 1. SCHEMA BODY
// =====================================

export const bodySchema = z.object({
  namaLengkap: z
    .string({ error: "Nama wajib diisi dan harus berupa teks" })
    .trim()
    .min(3, "Nama minimal 3 karakter"),

  nisn: z
    .string({ error: "NISN wajib berupa string" })
    .regex(/^\d{10}$/, "NISN harus tepat 10 digit angka"),

  email: z.email({
    error: "Format email tidak valid",
  }),

  umur: z
    .number({ error: "Umur harus berupa angka" })
    .int("Umur harus bilangan bulat")
    .min(14, "Umur minimal 14 tahun")
    .max(21, "Umur maksimal 21 tahun"),

  jurusan: z.enum(["RPL", "TKJ", "DKV"], {
    error: "Jurusan harus RPL, TKJ, atau DKV",
  }),
});

// =====================================
// 2. SCHEMA QUERY
// =====================================

export const querySchema = z.object({
  jalur: z.enum(["reguler", "prestasi"], {
    error: "Jalur harus reguler atau prestasi",
  }),
});

// =====================================
// 3. SCHEMA PATH PARAM
// =====================================

export const paramSchema = z.object({
  kodeSekolah: z.string().min(3, "Kode sekolah minimal 3 karakter"),
});

// =====================================
// 4. FORMAT PESAN ERROR ZOD
// =====================================

const formatErrors = (issues: z.ZodIssue[]) => {
  return issues.map((issue) => ({
    field: issue.path.map(String).join(".") || "root",
    message: issue.message,
  }));
};

// =====================================
// 5. VALIDATOR BODY
// =====================================

export const validateBody = zValidator("json", bodySchema, (result, c) => {
  if (!result.success) {
    return c.json(
      {
        success: false,
        message: "Validasi Body gagal",
        errors: formatErrors(result.error.issues),
      },
      400,
    );
  }
});

// =====================================
// 6. VALIDATOR QUERY
// =====================================

export const validateQuery = zValidator("query", querySchema, (result, c) => {
  if (!result.success) {
    return c.json(
      {
        success: false,
        message: "Validasi Query gagal",
        errors: formatErrors(result.error.issues),
      },
      400,
    );
  }
});

// =====================================
// 7. VALIDATOR PATH PARAM
// =====================================

export const validateParam = zValidator("param", paramSchema, (result, c) => {
  if (!result.success) {
    return c.json(
      {
        success: false,
        message: "Validasi Path Param gagal",
        errors: formatErrors(result.error.issues),
      },
      400,
    );
  }
});

// =====================================
// 8. VALIDASI CONTENT-TYPE
// =====================================

export const requireJson: MiddlewareHandler = async (c, next) => {
  const contentType = c.req.header("content-type") ?? "";

  if (!/^application\/json(?:\s*;|$)/i.test(contentType.trim())) {
    return c.json(
      {
        success: false,
        message: "Content-Type harus application/json",
        errors: [
          {
            field: "Content-Type",
            message: "Pilih Body -> raw -> JSON di Postman",
          },
        ],
      },
      415,
    );
  }

  await next();
};

// =====================================
// 9. GLOBAL ERROR HANDLER
// =====================================

export const errorHandler: ErrorHandler = (err, c) => {
  if (err instanceof HTTPException) {
    return c.json(
      {
        success: false,
        message:
          err.status === 400
            ? "Format JSON atau request tidak valid"
            : err.status >= 500
              ? "Terjadi kesalahan internal server"
              : err.message,
        errors: [],
      },
      err.status,
    );
  }

  if (err instanceof SyntaxError) {
    return c.json(
      {
        success: false,
        message: "Format JSON tidak valid",
        errors: [
          {
            field: "body",
            message: "Periksa penulisan JSON",
          },
        ],
      },
      400,
    );
  }

  console.error("[SERVER ERROR]", err);

  return c.json(
    {
      success: false,
      message: "Terjadi kesalahan internal server",
      errors: [],
    },
    500,
  );
};

// =====================================
// 10. NOT FOUND HANDLER
// =====================================

export const notFoundHandler: NotFoundHandler = (c) => {
  return c.json(
    {
      success: false,
      message: "Endpoint tidak ditemukan",
      errors: [],
    },
    404,
  );
};

export const createUserSchema = z.object({
  first_name: z.string().trim().min(3, "Nama minimal 3 karakter"),

  nim: z.string().regex(/^\d{12}$/, "NIM harus 12 digit"),

  age: z
    .number()
    .int("Umur harus bilangan bulat")
    .min(14, "Umur minimal 14 tahun")
    .max(21, "Umur maksimal 21 tahun"),
});

export const userIdSchema = z.object({
  id: z.coerce.number().int().positive(),
});
