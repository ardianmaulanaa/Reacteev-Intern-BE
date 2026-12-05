// Validasi environment dan inisialisasi client S3 (tanpa request jaringan).

import { S3Client } from "bun";

console.log("SCRIPT BERJALAN");

function getEnv(key: string): string {
  const value = process.env[key];

  if (!value) {
    throw new Error(`${key} belum tersedia di .env`);
  }

  return value;
}

export const s3 = new S3Client({
  accessKeyId: getEnv("S3_ACCESS_KEY_ID"),
  secretAccessKey: getEnv("S3_SECRET"),
  bucket: getEnv("S3_BUCKET"),
  endpoint: getEnv("S3_ENDPOINT"),
  region: getEnv("S3_REGION"),
});
