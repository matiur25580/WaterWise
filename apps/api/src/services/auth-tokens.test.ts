import { describe, expect, it } from "vitest";
import { createRefreshToken, hashToken, signAccessToken, verifyAccessToken } from "./auth-tokens.js";

describe("authentication token services", () => {
  it("creates high-entropy opaque refresh tokens and hashes them deterministically", () => {
    const token = createRefreshToken();
    expect(token.length).toBeGreaterThan(50);
    expect(hashToken(token)).toHaveLength(64);
    expect(hashToken(token)).toBe(hashToken(token));
    expect(hashToken(token)).not.toBe(token);
  });

  it("signs and verifies issuer/audience-bound access claims", () => {
    const token = signAccessToken("507f1f77bcf86cd799439011");
    expect(verifyAccessToken(token)).toEqual({ sub: "507f1f77bcf86cd799439011", typ: "access" });
  });

  it("rejects tampered access tokens", () => {
    const token = signAccessToken("507f1f77bcf86cd799439011");
    expect(() => verifyAccessToken(token + "tampered")).toThrow();
  });
});
