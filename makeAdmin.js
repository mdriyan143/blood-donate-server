import "dotenv/config";
import { client, col } from "./config/db.js";

// Usage: npm run make-admin -- someone@example.com
const email = process.argv[2]?.toLowerCase();
if (!email) {
  console.error("Usage: npm run make-admin -- <email>");
  process.exit(1);
}

await client.connect();
const { matchedCount } = await col("user").updateOne({ email }, { $set: { role: "admin" } });
console.log(matchedCount ? `${email} is now an admin` : `No account found for ${email}`);
await client.close();
process.exit(matchedCount ? 0 : 1);
