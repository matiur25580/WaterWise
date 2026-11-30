import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { User } from "../models/user.js";
import { Membership } from "../models/membership.js";
import { RefreshSession } from "../models/refresh-session.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireTrustedOrigin } from "../middleware/require-origin.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/api-error.js";
import { createRefreshToken, hashToken, signAccessToken } from "../services/auth-tokens.js";

export const authRouter = Router();
const credentials = z.object({
  email: z.string().email().max(254).transform(value => value.trim().toLowerCase()),
  password: z.string().min(12).max(128)
});
const registration = credentials.extend({ displayName: z.string().trim().min(2).max(100) });

function setRefreshCookie(res: import("express").Response, token: string) {
  res.cookie("ww_refresh", token, {
    httpOnly: true, secure: env.COOKIE_SECURE, sameSite: "lax",
    path: "/api/v1/auth", maxAge: env.REFRESH_TOKEN_TTL_DAYS * 86400000
  });
}
function clearRefreshCookie(res: import("express").Response) {
  res.clearCookie("ww_refresh", { httpOnly: true, secure: env.COOKIE_SECURE, sameSite: "lax", path: "/api/v1/auth" });
}
async function issueSession(req: import("express").Request, res: import("express").Response, userId: string, familyId = randomUUID()) {
  const refreshToken = createRefreshToken();
  await RefreshSession.create({
    user: userId, familyId, tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 86400000),
    userAgent: req.get("user-agent")?.slice(0, 500), ipAddress: req.ip
  });
  setRefreshCookie(res, refreshToken);
  return { accessToken: signAccessToken(userId), tokenType: "Bearer", expiresIn: 900 };
}

authRouter.post("/register", async (req, res, next) => {
  try {
    const input = registration.parse(req.body);
    if (input.password.length < 12 || !/[A-Za-z]/.test(input.password) || !/[0-9]/.test(input.password)) {
      throw new ApiError(400, "WEAK_PASSWORD", "Password must be at least 12 characters and include letters and numbers");
    }
    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await User.create({ email: input.email, displayName: input.displayName, passwordHash });
    const session = await issueSession(req, res, user.id);
    res.status(201).json({ data: { user: { id: user.id, email: user.email, displayName: user.displayName }, ...session } });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return next(new ApiError(409, "EMAIL_EXISTS", "An account with this email already exists"));
    next(error);
  }
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const input = credentials.parse(req.body);
    const user = await User.findOne({ email: input.email }).select("+passwordHash");
    if (!user || user.status !== "active" || !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw new ApiError(401, "INVALID_CREDENTIALS", "Email or password is incorrect");
    }
    const session = await issueSession(req, res, user.id);
    res.json({ data: { user: { id: user.id, email: user.email, displayName: user.displayName }, ...session } });
  } catch (error) { next(error); }
});

authRouter.post("/refresh", requireTrustedOrigin, async (req, res, next) => {
  try {
    const token = req.cookies?.ww_refresh as string | undefined;
    if (!token) throw new ApiError(401, "SESSION_REQUIRED", "Refresh session is required");
    const tokenHash = hashToken(token);
    const session = await RefreshSession.findOne({ tokenHash });
    if (!session) throw new ApiError(401, "SESSION_INVALID", "Refresh session is invalid");
    if (session.usedAt) {
      await RefreshSession.updateMany({ familyId: session.familyId, revokedAt: { $exists: false } }, { $set: { revokedAt: new Date() } });
      clearRefreshCookie(res);
      throw new ApiError(401, "REFRESH_REUSE_DETECTED", "Session reuse detected; sign in again");
    }
    if (session.revokedAt || session.expiresAt <= new Date()) throw new ApiError(401, "SESSION_EXPIRED", "Refresh session has expired");
    const user = await User.findOne({ _id: session.user, status: "active" });
    if (!user) {
      await RefreshSession.updateMany({ familyId: session.familyId, revokedAt: { $exists: false } }, { $set: { revokedAt: new Date() } });
      clearRefreshCookie(res);
      throw new ApiError(401, "ACCOUNT_INACTIVE", "Account is unavailable");
    }
    const nextToken = createRefreshToken();
    const nextHash = hashToken(nextToken);
    const consumed = await RefreshSession.findOneAndUpdate(
      { _id: session._id, usedAt: { $exists: false }, revokedAt: { $exists: false } },
      { $set: { usedAt: new Date(), replacedByTokenHash: nextHash } }, { new: true }
    );
    if (!consumed) {
      const racedSession = await RefreshSession.findById(session._id);
      if (racedSession?.usedAt) {
        await RefreshSession.updateMany({ familyId: session.familyId, revokedAt: { $exists: false } }, { $set: { revokedAt: new Date() } });
        clearRefreshCookie(res);
        throw new ApiError(401, "REFRESH_REUSE_DETECTED", "Session reuse detected; sign in again");
      }
      throw new ApiError(401, "SESSION_INVALID", "Refresh session is no longer valid");
    }
    const replacementSession = await RefreshSession.create({
      user: session.user, familyId: session.familyId, tokenHash: nextHash,
      expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 86400000),
      userAgent: req.get("user-agent")?.slice(0, 500), ipAddress: req.ip
    });
    const originalSession = await RefreshSession.findById(session._id).select("revokedAt");
    if (originalSession?.revokedAt) {
      await RefreshSession.updateOne({ _id: replacementSession._id }, { $set: { revokedAt: new Date() } });
      clearRefreshCookie(res);
      throw new ApiError(401, "REFRESH_REUSE_DETECTED", "Session reuse detected; sign in again");
    }
    setRefreshCookie(res, nextToken);
    res.json({ data: { accessToken: signAccessToken(user.id), tokenType: "Bearer", expiresIn: 900 } });
  } catch (error) { next(error); }
});

authRouter.post("/logout", requireTrustedOrigin, async (req, res, next) => {
  try {
    const token = req.cookies?.ww_refresh as string | undefined;
    if (token) await RefreshSession.updateOne({ tokenHash: hashToken(token), revokedAt: { $exists: false } }, { $set: { revokedAt: new Date() } });
    clearRefreshCookie(res);
    res.status(204).send();
  } catch (error) { next(error); }
});

authRouter.post("/logout-all", authenticate, async (req, res, next) => {
  try {
    await RefreshSession.updateMany({ user: req.actor!.userId, revokedAt: { $exists: false } }, { $set: { revokedAt: new Date() } });
    clearRefreshCookie(res);
    res.status(204).send();
  } catch (error) { next(error); }
});

authRouter.get("/me", authenticate, async (req, res, next) => {
  try {
    const user = await User.findOne({ _id: req.actor!.userId, status: "active" }).select("email displayName");
    if (!user) throw new ApiError(401, "ACCOUNT_INACTIVE", "Account is unavailable");
    const memberships = await Membership.find({ user: user.id, status: "active" }).populate("organization", "name slug status").lean();
    res.json({ data: { user: { id: user.id, email: user.email, displayName: user.displayName }, memberships } });
  } catch (error) { next(error); }
});
