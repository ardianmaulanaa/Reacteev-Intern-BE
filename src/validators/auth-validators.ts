import { z } from "zod";
import { zValidator } from "@hono/zod-validator";

// =====================================
// 1. SCHEMA REGISTRATION
// =====================================

export const registerSchema = z.object({
  first_name: z
    .string()
    .trim()
    .min(3, "Nama minimal 3 karakter")
    .max(100, "Nama maksimal 100 karakter"),

  email: z
    .email("Format email tidak valid")
    .transform((value) => value.toLowerCase().trim()),

  password: z
    .string()
    .min(8, "Password minimal 8 karakter")
    .max(128, "Password maksimal 128 karakter"),

  nisn: z.string().regex(/^\d{10}$/, "NISN harus tepat 10 digit"),

  age: z
    .number()
    .int("Umur harus bilangan bulat")
    .min(14, "Umur minimal 14 tahun")
    .max(21, "Umur maksimal 21 tahun"),

  jurusan: z.enum(["RPL", "TKJ", "DKV"], {
    error: "Jurusan harus RPL, TKJ, atau DKV",
  }),
});

// =====================================
// 2. SCHEMA LOGIN
// =====================================

export const loginSchema = z.object({
  email: z
    .email("Format email tidak valid")
    .transform((value) => value.toLowerCase().trim()),

  password: z.string().min(1, "Password wajib diisi"),
});

// =====================================
// 3. TYPE INFERENCE
// =====================================

export type RegisterInput = z.infer<typeof registerSchema>;

export type LoginInput = z.infer<typeof loginSchema>;

// =====================================
// 4. VALIDATOR REGISTRATION
// =====================================

export const validateRegister = zValidator(
  "json",
  registerSchema,
  (result, c) => {
    if (!result.success) {
      return c.json(
        {
          success: false,
          message: "Validasi registrasi gagal",
          errors: result.error.issues.map((issue) => ({
            field: issue.path.map(String).join("."),
            message: issue.message,
          })),
        },
        400,
      );
    }
  },
);

// =====================================
// 5. VALIDATOR LOGIN
// =====================================

export const validateLogin = zValidator("json", loginSchema, (result, c) => {
  if (!result.success) {
    return c.json(
      {
        success: false,
        message: "Validasi login gagal",
        errors: result.error.issues.map((issue) => ({
          field: issue.path.map(String).join("."),
          message: issue.message,
        })),
      },
      400,
    );
  }
});
