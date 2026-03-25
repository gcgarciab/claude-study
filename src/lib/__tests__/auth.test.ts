import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));

const mockCookieStore = {
  get: vi.fn(),
  set: vi.fn(),
  delete: vi.fn(),
};

vi.mock("next/headers", () => ({
  cookies: vi.fn(() => Promise.resolve(mockCookieStore)),
}));

const mockSign = vi.fn(() => "mock-jwt-token");
const mockJwtVerify = vi.fn();

vi.mock("jose", () => ({
  SignJWT: vi.fn().mockImplementation(() => ({
    setProtectedHeader: vi.fn().mockReturnThis(),
    setExpirationTime: vi.fn().mockReturnThis(),
    setIssuedAt: vi.fn().mockReturnThis(),
    sign: mockSign,
  })),
  jwtVerify: (...args: unknown[]) => mockJwtVerify(...args),
}));

import {
  createSession,
  getSession,
  deleteSession,
  verifySession,
} from "../auth";
import { NextRequest } from "next/server";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("createSession", () => {
  it("signs a JWT and sets an httpOnly cookie", async () => {
    await createSession("user-123", "test@example.com");

    expect(mockSign).toHaveBeenCalled();
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      "auth-token",
      "mock-jwt-token",
      expect.objectContaining({
        httpOnly: true,
        sameSite: "lax",
        path: "/",
      })
    );
  });

  it("sets cookie expiration to 7 days from now", async () => {
    const before = Date.now();
    await createSession("user-123", "test@example.com");
    const after = Date.now();

    const setCookieCall = mockCookieStore.set.mock.calls[0];
    const expires = setCookieCall[2].expires as Date;
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

    expect(expires.getTime()).toBeGreaterThanOrEqual(before + sevenDaysMs);
    expect(expires.getTime()).toBeLessThanOrEqual(after + sevenDaysMs);
  });
});

describe("getSession", () => {
  it("returns session payload when token is valid", async () => {
    const payload = {
      userId: "user-123",
      email: "test@example.com",
      expiresAt: new Date().toISOString(),
    };
    mockCookieStore.get.mockReturnValue({ value: "valid-token" });
    mockJwtVerify.mockResolvedValue({ payload });

    const session = await getSession();

    expect(session).toEqual(payload);
    expect(mockJwtVerify.mock.calls[0][0]).toBe("valid-token");
    expect(mockJwtVerify.mock.calls[0][1]).toBeDefined();
  });

  it("returns null when no token cookie exists", async () => {
    mockCookieStore.get.mockReturnValue(undefined);

    const session = await getSession();

    expect(session).toBeNull();
    expect(mockJwtVerify).not.toHaveBeenCalled();
  });

  it("returns null when token verification fails", async () => {
    mockCookieStore.get.mockReturnValue({ value: "invalid-token" });
    mockJwtVerify.mockRejectedValue(new Error("JWT expired"));

    const session = await getSession();

    expect(session).toBeNull();
  });
});

describe("deleteSession", () => {
  it("deletes the auth-token cookie", async () => {
    await deleteSession();

    expect(mockCookieStore.delete).toHaveBeenCalledWith("auth-token");
  });
});

describe("verifySession", () => {
  function buildRequest(token?: string) {
    const cookieMap = new Map();
    if (token) {
      cookieMap.set("auth-token", { value: token });
    }
    return {
      cookies: {
        get: (name: string) => cookieMap.get(name),
      },
    } as unknown as NextRequest;
  }

  it("returns session payload when request has valid token", async () => {
    const payload = {
      userId: "user-456",
      email: "other@example.com",
      expiresAt: new Date().toISOString(),
    };
    mockJwtVerify.mockResolvedValue({ payload });

    const session = await verifySession(buildRequest("valid-token"));

    expect(session).toEqual(payload);
  });

  it("returns null when request has no token", async () => {
    const session = await verifySession(buildRequest());

    expect(session).toBeNull();
    expect(mockJwtVerify).not.toHaveBeenCalled();
  });

  it("returns null when request token is invalid", async () => {
    mockJwtVerify.mockRejectedValue(new Error("invalid signature"));

    const session = await verifySession(buildRequest("bad-token"));

    expect(session).toBeNull();
  });
});
