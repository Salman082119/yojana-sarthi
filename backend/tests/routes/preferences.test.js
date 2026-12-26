// routes/preferences.test.js
import { describe, it, expect, vi, beforeEach } from "vitest";
import { createRequire } from "module";
import jwt from "jsonwebtoken";
import request from "supertest";
import express from "express";

const require = createRequire(import.meta.url);
const pool = require("../../db.js");
const preferencesRouter = require("../../routes/preferences.js");

let mockQuery;
const TEST_SECRET = process.env.JWT_SECRET || "test-secret";

function makeApp() {
  const app = express();
  app.use(express.json());
  app.use("/api/preferences", preferencesRouter);
  return app;
}

function authHeader(userId = 42) {
  const token = jwt.sign({ userId, role: "user" }, TEST_SECRET);
  return `Bearer ${token}`;
}

beforeEach(() => {
  process.env.JWT_SECRET = TEST_SECRET;
  mockQuery = vi.fn();
  pool.query = mockQuery;
});

describe("/api/preferences", () => {
  it("rejects unauthenticated requests with 401", async () => {
    const res = await request(makeApp()).get("/api/preferences");
    expect(res.status).toBe(401);
  });

  it("returns empty defaults when user has no saved preferences", async () => {
    mockQuery.mockResolvedValue({ rows: [] });
    const res = await request(makeApp()).get("/api/preferences").set("Authorization", authHeader());
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ doc_checklist: {}, family_profiles: [] });
  });

  it("validates PUT payload", async () => {
    const res = await request(makeApp())
      .put("/api/preferences")
      .set("Authorization", authHeader())
      .send({});
    expect(res.status).toBe(400);
  });

  it("saves and returns updated preferences", async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [{ doc_checklist: {}, family_profiles: [] }] })
      .mockResolvedValueOnce({
        rows: [{ doc_checklist: { pmkisan: { 0: true } }, family_profiles: [{ name: "Self" }] }],
      });
    const res = await request(makeApp())
      .put("/api/preferences")
      .set("Authorization", authHeader())
      .send({ doc_checklist: { pmkisan: { 0: true } }, family_profiles: [{ name: "Self" }] });
    expect(res.status).toBe(200);
    expect(res.body.doc_checklist.pmkisan[0]).toBe(true);
    expect(res.body.family_profiles).toHaveLength(1);
  });
});
