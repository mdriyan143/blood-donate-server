import request from "supertest";
import { createApp } from "../../src/app.js";
import { db } from "../../src/lib/db.js";

export const app = createApp();
const ORIGIN = "http://localhost:3000";

export const profile = {
  name: "Test Donor",
  image: "https://example.com/a.png",
  bloodGroup: "O+",
  district: "Dhaka",
  upazila: "Savar",
};

export async function createUser(email: string, overrides: Record<string, string> = {}) {
  const { role, status, ...fields } = overrides;
  const signUp = await request(app)
    .post("/api/auth/sign-up/email")
    .set("Origin", ORIGIN)
    .send({ ...profile, ...fields, email, password: "Passw0rd!123" });
  if (signUp.status !== 200) throw new Error(`Sign up failed: ${JSON.stringify(signUp.body)}`);

  if (role || status) {
    await db.collection("user").updateOne({ email }, { $set: { ...(role && { role }), ...(status && { status }) } });
  }
  const cookie = signUp.headers["set-cookie"] as unknown as string[];
  const token = await request(app).get("/api/auth/token").set("Cookie", cookie);
  return { id: signUp.body.user.id as string, email, cookie, auth: `Bearer ${token.body.token}` };
}

export const validRequest = {
  recipientName: "Rahima Begum",
  district: "Dhaka",
  upazila: "Savar",
  hospitalName: "Enam Medical College Hospital",
  fullAddress: "Thana Road, Savar, Dhaka",
  bloodGroup: "B+",
  donationDate: "2099-01-10",
  donationTime: "10:30",
  message: "Needed for an operation scheduled in the morning.",
};
