// endpoint POST /files
import { Hono } from "hono";
import {
  uploadFile,
  getAllFiles,
  getFileById,
  updateFile,
  softDeleteFile,
} from "../services/files-service";

import { getImageFromS3 } from "../services/s3-service";

import { sessionAuthMiddleware } from "../middleware/session-auth-middleware";

import type { AuthEnv } from "../middleware/session-auth-middleware";

import { requireRole } from "../middleware/authorization-middleware";

const files = new Hono<AuthEnv>();

files.use("*", sessionAuthMiddleware);

files.post("/", requireRole("admin"), async (c) => {
  try {
    const body = await c.req.parseBody();

    const file = body["file"];

    if (!(file instanceof File)) {
      return c.json(
        {
          success: false,
          message: "File tidak ditemukan",
        },
        400,
      );
    }

    // Validasi format gambar
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      return c.json(
        {
          success: false,
          message: "Format file harus JPG, PNG, atau WEBP",
        },
        400,
      );
    }

    // Maksimal 5 MB
    if (file.size > 5 * 1024 * 1024) {
      return c.json(
        {
          success: false,
          message: "Ukuran file maksimal 5 MB",
        },
        400,
      );
    }

    const result = await uploadFile(file);

    return c.json(
      {
        success: true,
        message: "File berhasil diupload",
        data: result,
      },
      201,
    );
  } catch (error) {
    console.error("Upload error:", error);

    return c.json(
      {
        success: false,
        message: "Gagal mengupload file",
      },
      500,
    );
  }
});

// ------------------------------------------------------------------------------

// GET ALL - Mengambil semua file dengan pagination
files.get("/", requireRole("user", "admin"), async (c) => {
  try {
    const page = Number(c.req.query("page") ?? 1);
    const limit = Number(c.req.query("limit") ?? 10);

    // Validasi pagination
    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 100
    ) {
      return c.json(
        {
          success: false,
          message: "Page harus positif dan limit harus 1-100",
        },
        400,
      );
    }

    const result = await getAllFiles(page, limit);

    return c.json({
      success: true,
      message: "Berhasil mengambil data file",
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error("Get files error:", error);

    return c.json(
      {
        success: false,
        message: "Gagal mengambil data file",
      },
      500,
    );
  }
});

// ------------------------------------------------------------------------------

// GET ONE - Mengambil file berdasarkan ID
files.get("/:id", requireRole("user", "admin"), async (c) => {
  try {
    const id = Number(c.req.param("id"));

    // Validasi ID
    if (!Number.isInteger(id) || id < 1) {
      return c.json(
        {
          success: false,
          message: "ID harus berupa angka positif",
        },
        400,
      );
    }

    const result = await getFileById(id);

    // Jika file tidak ditemukan
    if (!result) {
      return c.json(
        {
          success: false,
          message: "File tidak ditemukan",
        },
        404,
      );
    }

    return c.json({
      success: true,
      message: "File berhasil ditemukan",
      data: result,
    });
  } catch (error) {
    console.error("Get file error:", error);

    return c.json(
      {
        success: false,
        message: "Gagal mengambil data file",
      },
      500,
    );
  }
});

// ------------------------------------------------------------------------------

// UPDATE - Mengganti gambar berdasarkan ID
files.put("/:id", requireRole("admin"), async (c) => {
  try {
    const id = Number(c.req.param("id"));

    if (!Number.isInteger(id) || id < 1) {
      return c.json(
        {
          success: false,
          message: "ID harus berupa angka positif",
        },
        400,
      );
    }

    const body = await c.req.parseBody();
    const file = body["file"];

    if (!(file instanceof File)) {
      return c.json(
        {
          success: false,
          message: "File tidak ditemukan",
        },
        400,
      );
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      return c.json(
        {
          success: false,
          message: "Format harus JPG, PNG, atau WEBP",
        },
        400,
      );
    }

    if (file.size > 5 * 1024 * 1024) {
      return c.json(
        {
          success: false,
          message: "Ukuran file maksimal 5 MB",
        },
        400,
      );
    }

    const result = await updateFile(id, file);

    if (!result) {
      return c.json(
        {
          success: false,
          message: "File tidak ditemukan",
        },
        404,
      );
    }

    return c.json({
      success: true,
      message: "File berhasil diperbarui",
      data: result,
    });
  } catch (error) {
    console.error("Update file error:", error);

    return c.json(
      {
        success: false,
        message: "Gagal memperbarui file",
      },
      500,
    );
  }
});

// ------------------------------------------------------------------------------

files.delete("/:id", requireRole("admin"), async (c) => {
  try {
    const id = Number(c.req.param("id"));

    if (!Number.isInteger(id) || id < 1) {
      return c.json(
        {
          success: false,
          message: "ID harus berupa angka positif",
        },
        400,
      );
    }

    const result = await softDeleteFile(id);

    if (!result) {
      return c.json(
        {
          success: false,
          message: "File tidak ditemukan",
        },
        404,
      );
    }

    return c.json({
      success: true,
      message: "File berhasil dihapus",
      data: result,
    });
  } catch (error) {
    console.error(error);

    return c.json(
      {
        success: false,
        message: "Gagal menghapus file",
      },
      500,
    );
  }
});

// ------------------------------------------------------------------------------

files.get(
  "/:id/preview",
  sessionAuthMiddleware,
  requireRole("admin", "user"),

  async (c) => {
    const id = Number(c.req.param("id"));

    if (!Number.isSafeInteger(id) || id <= 0) {
      return c.json(
        {
          success: false,
          message: "ID file tidak valid",
        },
        400,
      );
    }

    const file = await getFileById(id);

    if (!file || file.deletedAt) {
      return c.json(
        {
          success: false,
          message: "File tidak ditemukan",
        },
        404,
      );
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.mimeType)) {
      return c.json(
        {
          success: false,
          message: "Format file tidak didukung",
        },
        415,
      );
    }

    const image = await getImageFromS3(file.objectKey);

    if (!image) {
      return c.json(
        {
          success: false,
          message: "Gambar tidak ditemukan",
        },
        404,
      );
    }

    return new Response(image, {
      headers: {
        "Content-Type": file.mimeType,
        "Content-Disposition": "inline",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  },
);

export default files;
