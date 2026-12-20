import { MongoClient } from "mongodb";

if (!process.env.MONGODB_URI) {
  throw new Error("MONGODB_URI is not set. Copy .env.example to .env and fill it in.");
}

export const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
export const db = client.db(process.env.DB_NAME || "LifePulse");

// short helper: col("funds") gives the funds collection
export const col = (name) => db.collection(name);

let ready;

async function init() {
  await client.connect();

  // BetterAuth creates the unique email index on "user" itself
  await Promise.all([
    col("user").createIndex({ role: 1, status: 1, bloodGroup: 1, district: 1, upazila: 1 }),
    col("donationRequests").createIndex({ requesterId: 1, createdAt: -1 }),
    col("donationRequests").createIndex({ status: 1, donationDate: 1 }),
    col("funds").createIndex({ stripeSessionId: 1 }, { unique: true }),
    col("funds").createIndex({ createdAt: -1 }),
    col("contactMessages").createIndex({ createdAt: -1 }),
  ]);

  console.log("MongoDB connected");
}

// safe to call many times: it connects only once
export function connectDB() {
  ready ??= init().catch((err) => {
    ready = undefined; // allow a retry on the next call
    throw err;
  });
  return ready;
}
