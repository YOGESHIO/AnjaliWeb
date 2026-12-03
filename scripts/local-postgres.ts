/**
 * Starts a throw-away local PostgreSQL server for development/testing without Docker.
 * Data lives in ./.local-postgres. Usage: npm run db:local  (keep it running)
 * Then use DATABASE_URL="postgresql://postgres:postgres@localhost:54329/anjali_academy"
 */
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import path from "node:path";

const dir = path.resolve(".local-postgres");
const port = Number(process.env.LOCAL_PG_PORT || 54329);

async function main() {
  const pg = new EmbeddedPostgres({ databaseDir: dir, user: "postgres", password: "postgres", port, persistent: true });
  if (!existsSync(path.join(dir, "PG_VERSION"))) {
    console.log("Initialising local PostgreSQL cluster…");
    await pg.initialise();
  }
  await pg.start();
  try {
    await pg.createDatabase("anjali_academy");
  } catch {
    /* already exists */
  }
  console.log(`Local PostgreSQL ready: postgresql://postgres:postgres@localhost:${port}/anjali_academy`);
  const stop = async () => {
    await pg.stop();
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  setInterval(() => undefined, 1 << 30);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
