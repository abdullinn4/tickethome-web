import { describe, expect, it } from "vitest";

import { loginSchema, registerSchema } from "./schema";

describe("loginSchema", () => {
  it("accepts a valid email and any non-empty password", () => {
    expect(loginSchema.safeParse({ email: "buyer@test.ru", password: "x" }).success).toBe(true);
  });

  it.each([
    ["not-an-email", "pass"],
    ["", "pass"],
    ["buyer@test.ru", ""],
  ])("rejects email %s with password %s", (email, password) => {
    expect(loginSchema.safeParse({ email, password }).success).toBe(false);
  });

  it("explains a mistyped email in Russian", () => {
    const result = loginSchema.safeParse({ email: "abc", password: "x" });
    expect(!result.success && result.error.issues[0].message).toBe("Похоже, в почте опечатка");
  });
});

describe("registerSchema", () => {
  const valid = { email: "new@test.ru", password: "12345678", confirmPassword: "12345678" };

  it("accepts matching passwords of 8+ characters", () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects a password shorter than 8 characters", () => {
    const result = registerSchema.safeParse({ ...valid, password: "1234567", confirmPassword: "1234567" });
    expect(result.success).toBe(false);
  });

  it("rejects mismatched passwords and points at the confirmation field", () => {
    const result = registerSchema.safeParse({ ...valid, confirmPassword: "87654321" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toEqual(["confirmPassword"]);
      expect(result.error.issues[0].message).toBe("Пароли не совпадают");
    }
  });
});
