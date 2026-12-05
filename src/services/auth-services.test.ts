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
const password = "password-for-test";
const passwordHash = await Bun.password.hash(password, {
  algorithm: "argon2id",
});
const publicUser = {
  id: 1,
  first_name: "Siswa Test",
  email: "siswa@example.com",
  role: "student" as const,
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
  profileValues.mockClear();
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
});
