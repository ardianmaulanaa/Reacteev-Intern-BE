const HASH_OPTIONS = {
  algorithm: "argon2id",
} as const;

// =====================================
// 1. HASH PASSWORD
// =====================================

export async function hashPassword(password: string): Promise<string> {
  return Bun.password.hash(password, HASH_OPTIONS);
}

// =====================================
// 2. VERIFY PASSWORD
// =====================================

export async function verifyPassword(
  password: string,
  passwordHash: string,
): Promise<boolean> {
  return Bun.password.verify(password, passwordHash);
}
