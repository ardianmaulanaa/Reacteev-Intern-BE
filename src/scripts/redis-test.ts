import { redis } from "../lib/redis-client";

try {
  await redis.connect();

  console.log("Connection:", await redis.ping());

  await redis.setex("ppdb:test", 60, "Redis berhasil");

  const data = await redis.get("ppdb:test");

  console.log("Data:", data);
  console.log("TTL:", await redis.ttl("ppdb:test"));
} catch (error) {
  console.error("[REDIS ERROR]", error);
  process.exitCode = 1;
} finally {
  redis.close();
}
