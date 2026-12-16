import { MongoClient, type Db } from "mongodb";
import { env } from "../config/env.js";

// One client per process. The driver connects lazily and pools connections,
// which also suits serverless platforms that reuse warm instances.
export const mongoClient = new MongoClient(env.MONGODB_URI, {
  serverSelectionTimeoutMS: 8000,
  maxPoolSize: 10,
});

export const db: Db = mongoClient.db(env.DB_NAME);

let indexes: Promise<void> | undefined;

export function ensureIndexes(): Promise<void> {
  indexes ??= (async () => {
    await Promise.all([
      db.collection("user").createIndex({ email: 1 }, { unique: true }),
      db.collection("user").createIndex({ role: 1, status: 1, bloodGroup: 1, district: 1, upazila: 1 }),
      db.collection("donationRequests").createIndex({ requesterId: 1, createdAt: -1 }),
      db.collection("donationRequests").createIndex({ status: 1, donationDate: 1 }),
      db.collection("funds").createIndex({ stripeSessionId: 1 }, { unique: true }),
      db.collection("funds").createIndex({ createdAt: -1 }),
      db.collection("contactMessages").createIndex({ createdAt: -1 }),
    ]);
  })().catch((error) => {
    indexes = undefined;
    throw error;
  });
  return indexes;
}
