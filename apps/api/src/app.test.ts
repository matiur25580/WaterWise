import { describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "./app.js";

describe("WaterWise API foundation", () => {
  it("exposes the versioned API descriptor", async () => {
    const response = await request(app).get("/api/v1");
    expect(response.status).toBe(200);
    expect(response.body.data.version).toBe("v1");
  });

  it("exposes a health endpoint without requiring a database connection", async () => {
    const response = await request(app).get("/api/v1/health");
    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("ok");
  });

  it("returns a consistent not-found envelope", async () => {
    const response = await request(app).get("/missing");
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });
});
