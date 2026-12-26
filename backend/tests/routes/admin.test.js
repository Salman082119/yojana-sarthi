// routes/admin.test.js
// Patches the shared pool instance + real JWT with test secret.

import { describe, it, expect, vi, beforeEach } from "vitest";
import { createRequire } from "module";

const require = createRequire(import.meta.url);

process.env.JWT_SECRET = "test-secret";

const pool = require("../../db.js");
const jwt = require("jsonwebtoken");
let mockQuery;
const signToken = (userId) => jwt.sign({ userId }, process.env.JWT_SECRET);

beforeEach(() => {
  mockQuery = vi.fn();
  pool.query = mockQuery;
});

import request from "supertest";
import express from "express";
const adminRouter = require("../../routes/admin.js");

function makeApp() {
  const app = express();
  app.use(express.json());
  app.use("/api/admin", adminRouter);
  return app;
}

describe("GET /api/admin/stats", () => {
  it("returns 401 without token", async () => {
    const res = await request(makeApp()).get("/api/admin/stats");
    expect(res.status).toBe(401);
  });

  it("returns 403 for non-admin users", async () => {
    mockQuery.mockResolvedValueOnce({ rows: [{ role: "user" }] });
    const res = await request(makeApp())
      .get("/api/admin/stats")
      .set("Authorization", `Bearer ${signToken(5)}`);
    expect(res.status).toBe(403);
    expect(res.body.error).toContain("Admin access required");
  });

  it("returns stats for admin users", async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [{ role: "admin" }] })
      .mockResolvedValueOnce({ rows: [{ total: 5 }] })
      .mockResolvedValueOnce({ rows: [{ total: 12 }] })
      .mockResolvedValueOnce({ rows: [{ total: 3 }] })
      .mockResolvedValueOnce({ rows: [{ total: 64 }] })
      .mockResolvedValueOnce({ rows: [{ day: "2026-09-01", n: 2 }] })
      .mockResolvedValueOnce({ rows: [{ id: "pmkisan", name: "PM Kisan", n: 10 }] })
      .mockResolvedValueOnce({ rows: [{ state: "UP", n: 6 }] })
      .mockResolvedValueOnce({ rows: [{ category: "Agriculture", n: 4 }] });

    const res = await request(makeApp())
      .get("/api/admin/stats")
      .set("Authorization", `Bearer ${signToken(1)}`);

    expect(res.status).toBe(200);
    expect(res.body.users).toBe(5);
    expect(res.body.checks).toBe(12);
    expect(res.body.schemes).toBe(64);
  });

  it("returns 500 when role query fails", async () => {
    mockQuery.mockRejectedValueOnce(new Error("db down"));
    const res = await request(makeApp())
      .get("/api/admin/stats")
      .set("Authorization", `Bearer ${signToken(1)}`);
    expect(res.status).toBe(500);
  });
});

describe("Admin scheme CRUD", () => {
  const adminToken = () => `Bearer ${signToken(1)}`;
  const allowAdmin = () => mockQuery.mockResolvedValueOnce({ rows: [{ role: "admin" }] });

  it("POST /api/admin/schemes rejects missing required fields", async () => {
    allowAdmin();
    const res = await request(makeApp())
      .post("/api/admin/schemes")
      .set("Authorization", adminToken())
      .send({ name: "Incomplete" });
    expect(res.status).toBe(400);
  });

  it("POST /api/admin/schemes rejects invalid level", async () => {
    allowAdmin();
    const res = await request(makeApp())
      .post("/api/admin/schemes")
      .set("Authorization", adminToken())
      .send({ id: "test_s", name: "Test Scheme", level: "district", category: "Health" });
    expect(res.status).toBe(400);
  });

  it("POST /api/admin/schemes creates a scheme with sanitized id", async () => {
    allowAdmin();
    const created = { id: "my_scheme_1", name: "My Scheme", level: "state", state: "Assam", category: "Health" };
    mockQuery.mockResolvedValueOnce({ rows: [created] });
    const res = await request(makeApp())
      .post("/api/admin/schemes")
      .set("Authorization", adminToken())
      .send({
        id: "My Scheme 1",
        name: "My Scheme",
        level: "state",
        state: "Assam",
        category: "Health",
        official_link: "https://assam.gov.in",
        documents: ["Aadhaar card"],
        steps: ["Apply online"],
      });
    expect(res.status).toBe(201);
    expect(res.body.scheme).toEqual(created);
    expect(mockQuery.mock.calls[1][1][0]).toBe("my_scheme_1");
  });

  it("POST /api/admin/schemes returns 409 on duplicate id", async () => {
    allowAdmin();
    const dupErr = new Error("duplicate");
    dupErr.code = "23505";
    mockQuery.mockRejectedValueOnce(dupErr);
    const res = await request(makeApp())
      .post("/api/admin/schemes")
      .set("Authorization", adminToken())
      .send({ id: "pmkisan", name: "PM-KISAN", level: "central", category: "Agriculture" });
    expect(res.status).toBe(409);
  });

  it("PUT /api/admin/schemes/:id rejects empty update", async () => {
    allowAdmin();
    const res = await request(makeApp())
      .put("/api/admin/schemes/pmkisan")
      .set("Authorization", adminToken())
      .send({});
    expect(res.status).toBe(400);
  });

  it("PUT /api/admin/schemes/:id returns 404 when scheme missing", async () => {
    allowAdmin();
    mockQuery.mockResolvedValueOnce({ rows: [] });
    const res = await request(makeApp())
      .put("/api/admin/schemes/missing")
      .set("Authorization", adminToken())
      .send({ name: "Updated" });
    expect(res.status).toBe(404);
  });

  it("PUT /api/admin/schemes/:id updates an existing scheme", async () => {
    allowAdmin();
    mockQuery.mockResolvedValueOnce({ rows: [{ id: "pmkisan", name: "PM-KISAN Updated" }] });
    const res = await request(makeApp())
      .put("/api/admin/schemes/pmkisan")
      .set("Authorization", adminToken())
      .send({ name: "PM-KISAN Updated" });
    expect(res.status).toBe(200);
    expect(res.body.scheme.name).toBe("PM-KISAN Updated");
  });

  it("DELETE /api/admin/schemes/:id returns 404 when scheme missing", async () => {
    allowAdmin();
    mockQuery.mockResolvedValueOnce({ rows: [] });
    const res = await request(makeApp())
      .delete("/api/admin/schemes/missing")
      .set("Authorization", adminToken());
    expect(res.status).toBe(404);
  });

  it("DELETE /api/admin/schemes/:id deletes an existing scheme", async () => {
    allowAdmin();
    mockQuery.mockResolvedValueOnce({ rows: [{ id: "pmkisan" }] });
    const res = await request(makeApp())
      .delete("/api/admin/schemes/pmkisan")
      .set("Authorization", adminToken());
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });
});
