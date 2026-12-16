import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { ensureIndexes, mongoClient } from "./lib/db.js";

async function start() {
  await mongoClient.connect();
  await ensureIndexes();
  const server = createApp().listen(env.PORT, () => {
    console.log(`API listening on port ${env.PORT}`);
  });

  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.on(signal, () => {
      server.close(() => void mongoClient.close().then(() => process.exit(0)));
    });
  }
}

start().catch((error) => {
  console.error("Failed to start:", error);
  process.exit(1);
});
