import { db, mongoClient } from "../lib/db.js";

// Usage: npm run make-admin -- someone@example.com
const email = process.argv[2]?.toLowerCase();
if (!email) {
  console.error("Usage: npm run make-admin -- <email>");
  process.exit(1);
}

const { matchedCount } = await db.collection("user").updateOne({ email }, { $set: { role: "admin" } });
console.log(matchedCount ? `${email} is now an admin` : `No account found for ${email}`);
await mongoClient.close();
process.exit(matchedCount ? 0 : 1);
