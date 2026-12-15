import { RedisClient } from "bun";

export const redis = new RedisClient(
  process.env.REDIS_URL ?? "redis://127.0.0.1:6379",
  {
    connectionTimeout: 1000,
    maxRetries: 1,
  },
);
