import { beforeEach, describe, expect, mock, test } from "bun:test";

const selectRows = mock(async (): Promise<unknown[]> => []);
const returning = mock(async (): Promise<unknown[]> => []);
const profileValues = mock(async () => undefined);
const insertUser = mock(() => ({ values: () => ({ returning }) }));
const insertProfile = mock(() => ({ values: profileValues }));

mock.module("../db", () => ({
  db: {
    select: () => ({
      from: () => ({ where: () => ({ limit: selectRows }) }),
    }),
    transaction: async (callback: (tx: unknown) => Promise<unknown>) =>
      callback({
        insert: (table: unknown) =>
          table === users ? insertUser() : insertProfile(),
      }),
  },
}));

const { users } = await import("../db/schema");
const { loginUser, registerUser } = await import("./auth-service");
const { default: auth } = await import("../routes/auth");
const password = "password-for-test";
const passwordHash = await Bun.password.hash(password, {
  algorithm: "argon2id",
});
const publicUser = {
  id: 1,
  first_name: "Siswa Test",
  email: "siswa@example.com",
  role: "user" as const,
};
const input = {
  first_name: publicUser.first_name,
  email: publicUser.email,
  password,
  nisn: "1234567890",
  age: 16,
  jurusan: "RPL" as const,
};

beforeEach(() => {
  selectRows.mockReset();
  returning.mockReset();
  profileValues.mockReset();
  profileValues.mockResolvedValue(undefined);
  selectRows.mockResolvedValue([]);
  returning.mockResolvedValue([publicUser]);
});

describe("loginUser", () => {
  test("returns null when the account is missing", async () => {
    expect(await loginUser(input)).toBeNull();
  });

  test.each([
    { email: publicUser.email, password_hash: null },
    { email: null, password_hash: passwordHash },
  ])("rejects legacy accounts without credentials: %j", async (credentials) => {
    selectRows.mockResolvedValue([{ ...publicUser, ...credentials }]);
    expect(await loginUser(input)).toBeNull();
  });

  test("rejects an incorrect password", async () => {
    selectRows.mockResolvedValue([
      { ...publicUser, password_hash: passwordHash },
    ]);
    expect(
      await loginUser({ ...input, password: "wrong-password" }),
    ).toBeNull();
  });

  test("returns public fields only for a valid login", async () => {
    selectRows.mockResolvedValue([
      { ...publicUser, password_hash: passwordHash },
    ]);
    expect(await loginUser(input)).toEqual(publicUser);
  });
});

describe("registerUser", () => {
  test("returns a public user and creates the linked profile", async () => {
    expect(await registerUser(input)).toEqual(publicUser);
    expect(profileValues).toHaveBeenCalledWith({
      user_id: publicUser.id,
      nisn: input.nisn,
      age: input.age,
      jurusan: input.jurusan,
    });
  });

  test.each([[], [{ ...publicUser, email: null }]])(
    "rejects an incomplete insert result before creating a profile: %j",
    async (...rows) => {
      returning.mockResolvedValue(rows);
      await expect(registerUser(input)).rejects.toMatchObject({ status: 500 });
      expect(profileValues).not.toHaveBeenCalled();
    },
  );

  test("maps duplicate credentials to a conflict", async () => {
    returning.mockRejectedValue({ cause: { code: "23505" } });
    await expect(registerUser(input)).rejects.toMatchObject({ status: 409 });
  });

  test.each([false, true])(
    "handles Bun duplicate NISN errors (wrapped: %s)",
    async (wrapped) => {
      const error = {
        code: "ERR_POSTGRES_SERVER_ERROR",
        errno: "23505",
        constraint: "student_profiles_nisn_unique",
      };
      profileValues.mockRejectedValue(wrapped ? { cause: error } : error);
      await expect(registerUser(input)).rejects.toMatchObject({
        status: 409,
        message: "NISN sudah terdaftar",
      });
    },
  );

  test("preserves unexpected database errors", async () => {
    const error = new Error("Database unavailable");
    returning.mockRejectedValue(error);
    await expect(registerUser(input)).rejects.toBe(error);
  });
});

describe("POST /register", () => {
  test.each([
    ["student_profiles_nisn_unique", "NISN sudah terdaftar"],
    ["users_email_unique", "Email sudah terdaftar"],
  ])("returns HTTP 409 for %s", async (constraint, message) => {
    const error = {
      cause: {
        code: "ERR_POSTGRES_SERVER_ERROR",
        errno: "23505",
        constraint,
      },
    };
    if (constraint === "users_email_unique") returning.mockRejectedValue(error);
    else profileValues.mockRejectedValue(error);

    const response = await auth.request("/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ success: false, message });
  });
});
