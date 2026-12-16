import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db, ensureIndexes, mongoClient } from "../src/lib/db.js";
import { app, createUser, profile } from "./support/helpers.js";

beforeAll(async () => {
  await db.dropDatabase();
  await ensureIndexes();
});
afterAll(() => mongoClient.close());

const signUp = (body: object) =>
  request(app).post("/api/auth/sign-up/email").set("Origin", "http://localhost:3000").send(body);

describe("authentication", () => {
  it("registers active donors and ignores a role sent at sign up", async () => {
    const res = await signUp({ ...profile, email: "a@test.dev", password: "Passw0rd!123", role: "admin" });
    const doc = await db.collection("user").findOne({ email: "a@test.dev" });
    expect(res.status).toBe(200);
    expect(doc).toMatchObject({ role: "donor", status: "active" });
  });

  it("rejects a location outside the district", async () => {
    const res = await signUp({ ...profile, upazila: "Paba", email: "b@test.dev", password: "Passw0rd!123" });
    expect(res.status).toBe(400);
  });

  it("disables BetterAuth's unvalidated profile endpoint", async () => {
    const user = await createUser("c@test.dev");
    const res = await request(app)
      .post("/api/auth/update-user")
      .set("Cookie", user.cookie)
      .set("Origin", "http://localhost:3000")
      .send({ bloodGroup: "Z" });
    expect(res.status).toBe(404);
  });

  it("protects private APIs with a verified JWT", async () => {
    expect((await request(app).get("/api/users/me")).status).toBe(401);
    expect((await request(app).get("/api/users/me").set("Authorization", "Bearer nope")).status).toBe(401);
    const user = await createUser("d@test.dev");
    const res = await request(app).get("/api/users/me").set("Authorization", user.auth);
    expect(res.body).toMatchObject({ email: "d@test.dev", role: "donor", status: "active" });
  });

  it("updates the profile but never the email or role", async () => {
    const user = await createUser("e@test.dev");
    const res = await request(app)
      .patch("/api/users/me")
      .set("Authorization", user.auth)
      .send({ ...profile, name: "New Name", email: "hacker@test.dev", role: "admin" });
    expect(res.body).toMatchObject({ name: "New Name", email: "e@test.dev", role: "donor" });
  });
});
