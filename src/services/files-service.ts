// mengatur logic dan insert metadata yg didapatkan dri endpoint api routes ke postgre
import { db } from "../db";
import { ppdbFiles } from "../db/schema";
import { s3 } from "../lib/s3-client";
import { isNull, desc, count, eq, and } from "drizzle-orm";

import {
  getCache,
  setCache,
  getFilesCacheKey,
  invalidateFilesCache,
} from "./cache-service";

type FileRow = typeof ppdbFiles.$inferSelect;

function serializeDate(value: Date | string | null) {
  return value instanceof Date ? value.toISOString() : value;
}

function toFileResponse(file: FileRow) {
  return {
    ...file,
    createdAt: serializeDate(file.createdAt),
    updatedAt: serializeDate(file.updatedAt),
    deletedAt: serializeDate(file.deletedAt),
  };
}

type FileResponse = ReturnType<typeof toFileResponse>;

type FilesResult = {
  data: FileResponse[];
  pagination: {
    page: number;
    limit: number;
    totalData: number;
    totalPages: number;
  };
};

export async function uploadFile(uploadedFile: File) {
  // proses upload
  const extension = uploadedFile.name.split(".").pop();

  const objectKey = `ppdb/${crypto.randomUUID()}.${extension}`;

  // Upload file ke Amazon S3
  const s3File = s3.file(objectKey);

  await s3File.write(uploadedFile);

  try {
    // Simpan metadata ke PostgreSQL
    const [savedFile] = await db
      .insert(ppdbFiles)
      .values({
        fileName: uploadedFile.name,
        objectKey,
        mimeType: uploadedFile.type,
        fileSize: uploadedFile.size,
      })
      .returning();

    return savedFile;
  } catch (error) {
    // Bersihkan file S3 jika penyimpanan database gagal
    await s3File.delete().catch(() => {});

    throw error;
  }
}

// ------------------------------------------------------------------------------

export async function getAllFiles(
  page: number,
  limit: number,
): Promise<FilesResult> {
  // 1. Buat cache key berdasarkan pagination
  const cacheKey = await getFilesCacheKey(`page:${page}:limit:${limit}`);

  // 2. Periksa Redis
  if (cacheKey) {
    const cached = await getCache<FilesResult>(cacheKey);

    if (cached !== null) {
      return cached;
    }
  }

  // 3. Hitung offset
  const offset = (page - 1) * limit;

  // 4. Ambil data PostgreSQL
  const data = await db
    .select()
    .from(ppdbFiles)
    .where(isNull(ppdbFiles.deletedAt))
    .orderBy(desc(ppdbFiles.createdAt))
    .limit(limit)
    .offset(offset);

  // 5. Hitung total data
  const [total] = await db
    .select({ total: count() })
    .from(ppdbFiles)
    .where(isNull(ppdbFiles.deletedAt));

  const totalData = total.total;

  const result: FilesResult = {
    data: data.map(toFileResponse),
    pagination: {
      page,
      limit,
      totalData,
      totalPages: Math.ceil(totalData / limit),
    },
  };

  // 6. Simpan hasil query ke Redis
  if (cacheKey) {
    await setCache(cacheKey, result);
  }

  // 7. Kembalikan data
  return result;
}

// ------------------------------------------------------------------------------

// Mengambil data langsung dari PostgreSQL
async function getFileByIdFromDb(id: number) {
  const [file] = await db
    .select()
    .from(ppdbFiles)
    .where(and(eq(ppdbFiles.id, id), isNull(ppdbFiles.deletedAt)))
    .limit(1);

  return file;
}

// Mengambil data menggunakan Redis Cache
export async function getFileById(id: number) {
  const cacheKey = await getFilesCacheKey(`id:${id}`);

  // 1. Periksa cache
  if (cacheKey) {
    const cached = await getCache<FileResponse>(cacheKey);

    if (cached !== null) {
      return cached;
    }
  }

  // 2. Jika cache miss, query PostgreSQL
  const file = await getFileByIdFromDb(id);

  if (!file) {
    return undefined;
  }

  const result = toFileResponse(file);

  // 3. Simpan cache
  if (cacheKey) {
    await setCache(cacheKey, result);
  }

  return result;
}

// UPDATE - Mengganti file gambar berdasarkan ID
export async function updateFile(id: number, uploadedFile: File) {
  // 1. Cari file lama di PostgreSQL
  const oldFile = await getFileByIdFromDb(id);

  if (!oldFile) {
    return undefined;
  }

  // 2. Buat object key baru
  const extension = uploadedFile.name.split(".").pop();

  const newObjectKey = `ppdb/${crypto.randomUUID()}.${extension}`;

  const newS3File = s3.file(newObjectKey);

  // 3. Upload gambar baru ke S3
  await newS3File.write(uploadedFile);

  try {
    // 4. Update metadata di PostgreSQL
    const [updatedFile] = await db
      .update(ppdbFiles)
      .set({
        fileName: uploadedFile.name,
        objectKey: newObjectKey,
        mimeType: uploadedFile.type,
        fileSize: uploadedFile.size,
        updatedAt: new Date(),
      })
      .where(and(eq(ppdbFiles.id, id), isNull(ppdbFiles.deletedAt)))
      .returning();

    if (!updatedFile) {
      await newS3File.delete().catch(() => {});
      return undefined;
    }

    if (!updatedFile) {
      await newS3File.delete().catch(() => {});
      return undefined;
    }

    // Invalidasi cache
    await invalidateFilesCache();

    // Hapus gambar lama dari S3
    try {
      await s3.file(oldFile.objectKey).delete();
    } catch (error) {
      console.error("Gagal menghapus gambar lama:", error);
    }

    return updatedFile;

    // 5. Hapus gambar lama dari S3
    try {
      await s3.file(oldFile.objectKey).delete();
    } catch (error) {
      console.error("Gagal menghapus gambar lama:", error);
    }

    return updatedFile;
  } catch (error) {
    // Jika update database gagal, hapus gambar baru
    await newS3File.delete().catch(() => {});

    throw error;
  }
}

// ------------------------------------------------------------------------------

// SOFT DELETE - Menghapus file berdasarkan ID

export async function softDeleteFile(id: number) {
  const [deletedFile] = await db
    .update(ppdbFiles)
    .set({
      deletedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(and(eq(ppdbFiles.id, id), isNull(ppdbFiles.deletedAt)))
    .returning();

  // Invalidasi cache jika delete berhasil
  if (deletedFile) {
    await invalidateFilesCache();
  }

  return deletedFile;
}
