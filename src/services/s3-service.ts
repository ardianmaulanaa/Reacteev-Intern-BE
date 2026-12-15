import { s3 } from "../lib/s3-client";

export async function getImageFromS3(objectKey: string) {
  const file = s3.file(objectKey);

  if (!(await file.exists())) {
    return null;
  }

  return await file.arrayBuffer();
}
