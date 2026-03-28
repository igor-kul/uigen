// @vitest-environment node
import { describe, test, expect, vi, beforeEach } from "vitest";
import { SignJWT } from "jose";

vi.mock("server-only", () => ({}));

const mockGet = vi.fn();
vi.mock("next/headers", () => ({
  cookies: () => Promise.resolve({ get: mockGet }),
}));

const JWT_SECRET = Buffer.from("development-secret-key");

async function signToken(
  payload: object,
  expiresIn: string = "7d"
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(expiresIn)
    .setIssuedAt()
    .sign(JWT_SECRET);
}

describe("getSession()", () => {
  beforeEach(() => {
    vi.resetModules();
    mockGet.mockReset();
  });

  test("returns null when no cookie is present", async () => {
    mockGet.mockReturnValue(undefined);
    const { getSession } = await import("@/lib/auth");
    expect(await getSession()).toBeNull();
  });

  test("returns null when cookie value is empty", async () => {
    mockGet.mockReturnValue({ value: "" });
    const { getSession } = await import("@/lib/auth");
    expect(await getSession()).toBeNull();
  });

  test("returns null when token is malformed", async () => {
    mockGet.mockReturnValue({ value: "not.a.valid.jwt" });
    const { getSession } = await import("@/lib/auth");
    expect(await getSession()).toBeNull();
  });

  test("returns null when token is expired", async () => {
    const token = await signToken(
      { userId: "u1", email: "a@b.com", expiresAt: new Date() },
      "-1s"
    );
    mockGet.mockReturnValue({ value: token });
    const { getSession } = await import("@/lib/auth");
    expect(await getSession()).toBeNull();
  });

  test("returns null when token is signed with a different secret", async () => {
    const wrongSecret = Buffer.from("wrong-secret");
    const token = await new SignJWT({ userId: "u1", email: "a@b.com" })
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime("7d")
      .setIssuedAt()
      .sign(wrongSecret);
    mockGet.mockReturnValue({ value: token });
    const { getSession } = await import("@/lib/auth");
    expect(await getSession()).toBeNull();
  });

  test("returns SessionPayload for a valid token", async () => {
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const token = await signToken({
      userId: "user-123",
      email: "test@example.com",
      expiresAt,
    });
    mockGet.mockReturnValue({ value: token });
    const { getSession } = await import("@/lib/auth");

    const session = await getSession();

    expect(session).not.toBeNull();
    expect(session?.userId).toBe("user-123");
    expect(session?.email).toBe("test@example.com");
  });
});
