import { redis } from "../lib/redis-client";

const CACHE_TTL = Number(process.env.CACHE_TTL ?? 60);

// GET CACHE
export async function getCache<T>(key: string): Promise<T | null> {
  try {
    const data = await redis.get(key);

    if (data === null) {
      console.log("[CACHE MISS]", key);
      return null;
    }

    const result = JSON.parse(data) as T;

    console.log("[CACHE HIT]", key);

    return result;
  } catch (error) {
    console.error("[CACHE GET ERROR]", error);
    return null;
  }
}

// SET CACHE
export async function setCache<T>(key: string, data: T, ttl = CACHE_TTL) {
  try {
    await redis.setex(key, ttl, JSON.stringify(data));
  } catch (error) {
    console.error("[CACHE SET ERROR]", error);
  }
}

// DELETE CACHE
export async function deleteCache(key: string) {
  try {
    await redis.del(key);
  } catch (error) {
    console.error("[CACHE DELETE ERROR]", error);
  }
}

const FILES_VERSION_KEY = "ppdb:files:version";

// Membuat cache key berdasarkan versi data
export async function getFilesCacheKey(suffix: string) {
  try {
    let version = await redis.get(FILES_VERSION_KEY);

    if (version === null) {
      version = crypto.randomUUID();
      await redis.set(FILES_VERSION_KEY, version);
    }

    return `ppdb:files:${version}:${suffix}`;
  } catch (error) {
    console.error("[CACHE KEY ERROR]", error);
    return null;
  }
}

// Invalidasi seluruh cache file
export async function invalidateFilesCache() {
  try {
    await redis.set(FILES_VERSION_KEY, crypto.randomUUID());

    console.log("[CACHE INVALIDATED] ppdb:files");
  } catch (error) {
    console.error("[CACHE INVALIDATION ERROR]", error);
  }
}
