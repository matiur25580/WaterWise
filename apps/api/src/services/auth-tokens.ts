import { createHash, randomBytes } from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export interface AccessClaims { sub: string; typ: "access"; }
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
export function createRefreshToken(): string {
  return randomBytes(48).toString("base64url");
}
export function signAccessToken(userId: string): string {
  return jwt.sign({ typ: "access" }, env.JWT_SECRET, {
    subject: userId, issuer: env.JWT_ISSUER, audience: env.JWT_AUDIENCE, expiresIn: "15m", algorithm: "HS256"
  });
}
export function verifyAccessToken(token: string): AccessClaims {
  const decoded = jwt.verify(token, env.JWT_SECRET, { issuer: env.JWT_ISSUER, audience: env.JWT_AUDIENCE, algorithms: ["HS256"] });
  if (typeof decoded === "string" || decoded.typ !== "access" || typeof decoded.sub !== "string") {
    throw new Error("Invalid access token");
  }
  return { sub: decoded.sub, typ: "access" };
}
