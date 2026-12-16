import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db, ensureIndexes, mongoClient } from "../src/lib/db.js";
import { app, createUser, validRequest } from "./support/helpers.js";

type User = Awaited<ReturnType<typeof createUser>>;
let owner: User, donor: User, volunteer: User, admin: User, blocked: User;

beforeAll(async () => {
  await db.dropDatabase();
  await ensureIndexes();
  owner = await createUser("owner@test.dev");
  donor = await createUser("donor@test.dev");
  volunteer = await createUser("vol@test.dev", { role: "volunteer" });
  admin = await createUser("admin@test.dev", { role: "admin" });
  blocked = await createUser("blocked@test.dev", { status: "blocked" });
});
afterAll(() => mongoClient.close());

const as = (user: User) => ({
  get: (url: string) => request(app).get(url).set("Authorization", user.auth),
  post: (url: string) => request(app).post(url).set("Authorization", user.auth),
  patch: (url: string) => request(app).patch(url).set("Authorization", user.auth),
  delete: (url: string) => request(app).delete(url).set("Authorization", user.auth),
});

const create = async (user = owner) => (await as(user).post("/api/requests").send(validRequest)).body.id as string;

describe("donation requests", () => {
  it("creates a pending request for the signed-in user", async () => {
    const res = await as(owner).post("/api/requests").send({ ...validRequest, status: "done" });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ status: "pending", requesterEmail: owner.email, donor: null });
  });

  it("stops blocked users from creating requests or donating", async () => {
    expect((await as(blocked).post("/api/requests").send(validRequest)).status).toBe(403);
    const id = await create();
    expect((await as(blocked).patch(`/api/requests/${id}/donate`)).status).toBe(403);
  });

  it("validates input", async () => {
    const res = await as(owner).post("/api/requests").send({ ...validRequest, donationDate: "2001-01-01" });
    expect(res.status).toBe(400);
    expect(res.body.details).toHaveProperty("donationDate");
  });

  it("lists only pending requests publicly, without contact details", async () => {
    const res = await request(app).get("/api/requests/pending");
    expect(res.status).toBe(200);
    expect(res.body.items.every((r: { status: string }) => r.status === "pending")).toBe(true);
    expect(res.body.items[0]).not.toHaveProperty("requesterEmail");
  });

  it("requires sign in for details", async () => {
    const id = await create();
    expect((await request(app).get(`/api/requests/${id}`)).status).toBe(401);
    expect((await as(donor).get(`/api/requests/${id}`)).status).toBe(200);
    expect((await as(donor).get("/api/requests/not-an-id")).status).toBe(404);
  });

  it("moves pending to inprogress once, then to done", async () => {
    const id = await create();
    expect((await as(owner).patch(`/api/requests/${id}/status`).send({ status: "done" })).status).toBe(409);
    expect((await as(owner).patch(`/api/requests/${id}/donate`)).status).toBe(400);

    const [first, second] = await Promise.all([
      as(donor).patch(`/api/requests/${id}/donate`),
      as(volunteer).patch(`/api/requests/${id}/donate`),
    ]);
    expect([first.status, second.status].sort()).toEqual([200, 409]);

    const done = await as(owner).patch(`/api/requests/${id}/status`).send({ status: "done" });
    expect(done.body.status).toBe("done");
    expect((await as(owner).patch(`/api/requests/${id}/status`).send({ status: "canceled" })).status).toBe(409);
  });

  it("lets volunteers change status but not edit or delete", async () => {
    const id = await create();
    await as(donor).patch(`/api/requests/${id}/donate`);
    expect((await as(volunteer).patch(`/api/requests/${id}`).send(validRequest)).status).toBe(403);
    expect((await as(volunteer).delete(`/api/requests/${id}`)).status).toBe(403);
    expect((await as(volunteer).patch(`/api/requests/${id}/status`).send({ status: "canceled" })).status).toBe(200);
  });

  it("limits donors to their own requests and lets admins manage all", async () => {
    const id = await create();
    expect((await as(donor).patch(`/api/requests/${id}`).send(validRequest)).status).toBe(403);
    expect((await as(donor).get("/api/requests")).status).toBe(403);
    expect((await as(admin).get("/api/requests")).status).toBe(200);
    expect((await as(admin).delete(`/api/requests/${id}`)).status).toBe(204);
  });

  it("filters and paginates a user's own requests", async () => {
    const res = await as(owner).get("/api/requests/mine?status=pending&limit=2&page=1");
    expect(res.body.items).toHaveLength(2);
    expect(res.body.totalPages).toBeGreaterThan(1);
    expect((await as(donor).get("/api/requests/mine")).body.total).toBe(0);
  });
});
