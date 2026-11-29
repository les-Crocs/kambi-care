import request from "supertest";
import { Express } from "express";
import { describe, expect, it, beforeAll } from "vitest";
import { createAppInstance } from "../src/app.js";

describe("Authentication & Token Service", () => {
  let app: Express;

  beforeAll(async () => {
    const instance = createAppInstance({ storageMode: "in-memory" });
    await instance.init();
    app = instance.app;
  });

  it("authenticates seeded users and returns valid token", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({
        email: "clinician@kambicare.org",
        password: "Password123!",
      });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.user).toBeDefined();
    expect(res.body.user.role).toBe("CLINICIAN");
    expect(res.body.user.email).toBe("clinician@kambicare.org");
    expect(res.body.user.passwordHash).toBeUndefined(); // Never expose hash
  });

  it("rejects login with invalid password", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({
        email: "clinician@kambicare.org",
        password: "WrongPassword!",
      });

    expect(res.status).toBe(401);
    expect(res.body.error).toBeDefined();
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("rejects login with non-existent email", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({
        email: "nonexistent@kambicare.org",
        password: "Password123!",
      });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("validates bearer token on /auth/me", async () => {
    const loginRes = await request(app)
      .post("/auth/login")
      .send({
        email: "frontdesk@kambicare.org",
        password: "Password123!",
      });

    const token = loginRes.body.token;

    const meRes = await request(app)
      .get("/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe("frontdesk@kambicare.org");
    expect(meRes.body.user.role).toBe("FRONT_DESK");
  });

  it("rejects requests with missing or forged token", async () => {
    const resMissing = await request(app).get("/auth/me");
    expect(resMissing.status).toBe(401);
    expect(resMissing.body.error.code).toBe("UNAUTHORIZED");

    const resForged = await request(app)
      .get("/auth/me")
      .set("Authorization", "Bearer invalid.token.payload");
    expect(resForged.status).toBe(401);
    expect(resForged.body.error.code).toBe("UNAUTHORIZED");
  });
});
