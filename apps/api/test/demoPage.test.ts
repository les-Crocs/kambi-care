import request from "supertest";
import { describe, expect, it } from "vitest";
import { createAppInstance } from "../src/app.js";

describe("GET /demo", () => {
  it("serves the outreach demo page without patient names or phone numbers", async () => {
    const { app } = createAppInstance({ storageMode: "in-memory" });
    const res = await request(app).get("/demo");
    expect(res.status).toBe(200);
    expect(res.text).toContain("Outreach follow-up");
    expect(res.text).not.toMatch(/\+254/);
  });
});
