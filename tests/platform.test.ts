import type { Server } from "node:http";
import Stripe from "stripe";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db, ensureIndexes, mongoClient } from "../src/lib/db.js";
import { app, createUser } from "./support/helpers.js";
import { sessions, startMockServices } from "./support/mockServices.js";

type User = Awaited<ReturnType<typeof createUser>>;
let donor: User, admin: User, volunteer: User, mocks: Server;

beforeAll(async () => {
  mocks = await startMockServices();
  await db.dropDatabase();
  await ensureIndexes();
  donor = await createUser("donor@test.dev", { name: "Karim" });
  admin = await createUser("admin@test.dev", { role: "admin" });
  volunteer = await createUser("vol@test.dev", { role: "volunteer" });
});
afterAll(async () => {
  mocks.close();
  await mongoClient.close();
});

describe("user administration", () => {
  it("only lets admins list, block and promote users", async () => {
    expect((await request(app).get("/api/users").set("Authorization", volunteer.auth)).status).toBe(403);
    const list = await request(app).get("/api/users?status=active&limit=2").set("Authorization", admin.auth);
    expect(list.body.items).toHaveLength(2);

    const patch = (path: string, body: object) =>
      request(app).patch(`/api/users/${donor.id}/${path}`).set("Authorization", admin.auth).send(body);
    expect((await patch("status", { status: "blocked" })).body.status).toBe("blocked");
    expect((await patch("status", { status: "active" })).body.status).toBe("active");
    expect((await patch("role", { role: "volunteer" })).body.role).toBe("volunteer");
    await patch("role", { role: "donor" });
  });

  it("stops admins from demoting themselves", async () => {
    const res = await request(app)
      .patch(`/api/users/${admin.id}/role`)
      .set("Authorization", admin.auth)
      .send({ role: "donor" });
    expect(res.status).toBe(400);
  });
});

describe("donor search", () => {
  const url = "/api/donors/search?bloodGroup=O%2B&district=Dhaka&upazila=Savar";

  it("masks email addresses for guests only", async () => {
    const guest = await request(app).get(url);
    expect(guest.body.map((d: { name: string }) => d.name)).toContain("Karim");
    expect(guest.body[0].email).toContain("•");
    const member = await request(app).get(url).set("Cookie", donor.cookie);
    expect(member.body[0].email).not.toContain("•");
  });

  it("requires every filter", async () => {
    expect((await request(app).get("/api/donors/search")).status).toBe(400);
  });
});

describe("funding", () => {
  it("records a payment once, only after it is paid and only for its owner", async () => {
    const checkout = await request(app)
      .post("/api/funds/checkout")
      .set("Authorization", donor.auth)
      .send({ amount: 500 });
    expect(checkout.status).toBe(201);
    const sessionId = [...sessions.keys()].at(-1)!;
    const confirm = (user: User) =>
      request(app).post("/api/funds/confirm").set("Authorization", user.auth).send({ sessionId });

    expect((await confirm(donor)).status).toBe(402);
    sessions.get(sessionId)!.payment_status = "paid";
    expect((await confirm(admin)).status).toBe(403);
    expect((await confirm(donor)).status).toBe(200);
    expect((await confirm(donor)).status).toBe(200);

    const list = await request(app).get("/api/funds").set("Authorization", donor.auth);
    expect(list.body).toMatchObject({ total: 1, totalAmount: 500 });
    expect(list.body.items[0]).toMatchObject({ userName: "Karim", amount: 500 });
  });

  it("verifies webhook signatures", async () => {
    const payload = JSON.stringify({ id: "evt_1", object: "event", type: "ping", data: { object: {} } });
    const send = (signature: string) =>
      request(app)
        .post("/api/funds/webhook")
        .set("Content-Type", "application/json")
        .set("stripe-signature", signature)
        .send(payload);
    expect((await send("bad")).status).toBe(400);
    const signature = new Stripe("sk_test_fake").webhooks.generateTestHeaderString({ payload, secret: "whsec_test" });
    expect((await send(signature)).status).toBe(200);
  });

  it("rejects amounts below the minimum", async () => {
    const res = await request(app).post("/api/funds/checkout").set("Authorization", donor.auth).send({ amount: 5 });
    expect(res.status).toBe(400);
  });
});

describe("stats, uploads, contact and chat", () => {
  it("gives staff totals and filled timelines", async () => {
    expect((await request(app).get("/api/stats/overview").set("Authorization", donor.auth)).status).toBe(403);
    const overview = await request(app).get("/api/stats/overview").set("Authorization", volunteer.auth);
    expect(overview.body).toMatchObject({ totalDonors: 1, totalFunding: 500 });
    for (const [range, size] of [["daily", 14], ["weekly", 12], ["monthly", 12]] as const) {
      const res = await request(app).get(`/api/stats/timeline?range=${range}`).set("Authorization", admin.auth);
      expect(res.body).toHaveLength(size);
    }
  });

  it("counts a new request in every timeline", async () => {
    await db.collection("donationRequests").insertOne({ status: "pending", bloodGroup: "A+", createdAt: new Date() });
    for (const range of ["daily", "weekly", "monthly"]) {
      const res = await request(app).get(`/api/stats/timeline?range=${range}`).set("Authorization", admin.auth);
      expect(res.body.at(-1).count).toBe(1);
    }
  });

  it("uploads real images and rejects other files", async () => {
    const png = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");
    const ok = await request(app).post("/api/uploads/avatar").attach("image", png, "a.png");
    expect(ok.status).toBe(201);
    const bad = await request(app).post("/api/uploads/avatar").attach("image", Buffer.from("<svg/>"), "a.png");
    expect(bad.status).toBe(400);
  });

  it("stores contact messages for admins", async () => {
    const body = { name: "Visitor", email: "v@test.dev", message: "We would like to host a camp." };
    expect((await request(app).post("/api/contact").send(body)).status).toBe(201);
    const inbox = await request(app).get("/api/contact").set("Authorization", admin.auth);
    expect(inbox.body.total).toBe(1);
    const id = inbox.body.items[0].id;
    expect((await request(app).delete(`/api/contact/${id}`).set("Authorization", admin.auth)).status).toBe(204);
  });

  it("answers donation questions with a medical disclaimer", async () => {
    const res = await request(app)
      .post("/api/chat")
      .send({ messages: [{ role: "user", content: "How often can I donate blood?" }] });
    expect(res.body.reply).toContain("3 months");
    expect(res.body.disclaimer).toContain("healthcare professional");
  });
});
