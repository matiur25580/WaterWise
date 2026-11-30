import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import request from "supertest";
import { app } from "./app.js";
import { env } from "./config/env.js";
import { User } from "./models/user.js";
import { Organization } from "./models/organization.js";
import { Membership } from "./models/membership.js";
import { RefreshSession } from "./models/refresh-session.js";

const origin = env.CLIENT_ORIGIN;
const password = "WaterUtilityPass123";

async function register(email: string, displayName: string) {
  return request(app).post("/api/v1/auth/register").set("Origin", origin).send({ email, displayName, password });
}

function cookieFrom(response: { headers: { 'set-cookie'?: string[] } }): string {
  const header = response.headers["set-cookie"];
  if (!header || !header[0]) throw new Error("Expected refresh cookie");
  return header[0].split(";")[0];
}

beforeAll(async () => {
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
});
beforeEach(async () => {
  await mongoose.connection.dropDatabase();
  await Promise.all([User.syncIndexes(), Organization.syncIndexes(), Membership.syncIndexes(), RefreshSession.syncIndexes()]);
});
afterAll(async () => {
  await mongoose.disconnect();
});

describe("WaterWise identity and tenant integration", () => {
  it("rotates refresh tokens and revokes the family after reuse", async () => {
    const registration = await register("owner@northwater.example", "North Water Owner");
    expect(registration.status).toBe(201);
    expect(registration.body.data.user.email).toBe("owner@northwater.example");
    expect(registration.body.data.user.passwordHash).toBeUndefined();
    const oldCookie = cookieFrom(registration);

    const attempts = await Promise.all([
      request(app).post("/api/v1/auth/refresh").set("Origin", origin).set("Cookie", oldCookie),
      request(app).post("/api/v1/auth/refresh").set("Origin", origin).set("Cookie", oldCookie)
    ]);
    const replayDetected = attempts.some(response =>
      response.status === 401 && response.body.error.code === "REFRESH_REUSE_DETECTED"
    );
    expect(replayDetected).toBe(true);
    const rotated = attempts.find(response => response.status === 200);
    if (rotated) {
      expect(rotated.body.data.accessToken).toBeTruthy();
      const newCookie = cookieFrom(rotated);
      const revokedReplacement = await request(app).post("/api/v1/auth/refresh")
        .set("Origin", origin).set("Cookie", newCookie);
      expect(revokedReplacement.status).toBe(401);
    }
  });

  it("creates owner membership and blocks access from a different tenant", async () => {
    const owner = await register("owner@district.example", "District Owner");
    const outsider = await register("outsider@other.example", "Outside User");
    const ownerToken = owner.body.data.accessToken as string;
    const outsiderToken = outsider.body.data.accessToken as string;

    const created = await request(app).post("/api/v1/organizations")
      .set("Authorization", `Bearer ${ownerToken}`).send({ name: "River District Water" });
    expect(created.status).toBe(201);
    const organizationId = created.body.data.organization.id as string;

    const ownerView = await request(app).get(`/api/v1/organizations/${organizationId}`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(ownerView.status).toBe(200);
    expect(ownerView.body.data.role).toBe("owner");

    const crossTenant = await request(app).get(`/api/v1/organizations/${organizationId}`)
      .set("Authorization", `Bearer ${outsiderToken}`);
    expect(crossTenant.status).toBe(404);
  });

  it("limits utility membership management and prevents owner removal", async () => {
    const owner = await register("owner@utility.example", "Utility Owner");
    const technician = await register("tech@utility.example", "Field Technician");
    const ownerToken = owner.body.data.accessToken as string;
    const technicianToken = technician.body.data.accessToken as string;
    const created = await request(app).post("/api/v1/organizations")
      .set("Authorization", `Bearer ${ownerToken}`).send({ name: "Coastal Water Authority" });
    const organizationId = created.body.data.organization.id as string;

    const added = await request(app).post(`/api/v1/organizations/${organizationId}/members`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ email: "tech@utility.example", role: "field_technician" });
    expect(added.status).toBe(201);

    const forbiddenMembers = await request(app).get(`/api/v1/organizations/${organizationId}/members`)
      .set("Authorization", `Bearer ${technicianToken}`);
    expect(forbiddenMembers.status).toBe(403);

    const members = await request(app).get(`/api/v1/organizations/${organizationId}/members`)
      .set("Authorization", `Bearer ${ownerToken}`);
    const ownerMembership = members.body.data.find((item: { role: string }) => item.role === "owner");
    const ownerRemoval = await request(app).delete(`/api/v1/organizations/${organizationId}/members/${ownerMembership._id}`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(ownerRemoval.status).toBe(409);
    expect(ownerRemoval.body.error.code).toBe("OWNER_TRANSFER_REQUIRED");
  });

  it("enforces normalized email uniqueness at the database layer", async () => {
    expect((await register("duplicate@utility.example", "First User")).status).toBe(201);
    const duplicate = await register("DUPLICATE@UTILITY.EXAMPLE", "Second User");
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe("EMAIL_EXISTS");
  });
});
