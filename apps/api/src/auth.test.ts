import { describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "./app.js";

describe("identity and access API boundaries", () => {
  it("rejects profile access without a bearer token", async () => {
    const response = await request(app).get("/api/v1/auth/me");
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("rejects organization access without authentication", async () => {
    const response = await request(app).get("/api/v1/organizations");
    expect(response.status).toBe(401);
  });

  it("validates registration input before attempting persistence", async () => {
    const response = await request(app).post("/api/v1/auth/register").send({ email: "not-an-email", password: "short" });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("requires the trusted origin and a refresh cookie", async () => {
    const response = await request(app).post("/api/v1/auth/refresh").set("Origin", "http://localhost:5173");
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("SESSION_REQUIRED");
  });

  it("rejects a foreign origin for cookie-authenticated refresh", async () => {
    const response = await request(app).post("/api/v1/auth/refresh").set("Origin", "https://attacker.example");
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("UNTRUSTED_ORIGIN");
  });
});
