// Creates the database tables by running migrations/001_init.sql.
// Uses a direct Postgres connection (DATABASE_URL), because tables cannot be
// created through the Supabase JS client.
//
// Run on its own with `node migrate.js`, or let seed.js call it.

const fs = require("fs");
const path = require("path");
const { Client } = require("pg");

const SQL_FILE = path.join(__dirname, "migrations", "001_init.sql");

async function migrate() {
  if (!process.env.DATABASE_URL) {
    console.error(
      [
        "ERROR: DATABASE_URL is not set in server/.env.",
        "Find it in the Supabase Dashboard → Settings → Database → Connection string → URI",
        "(Session mode, port 5432). It looks like:",
        "postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres",
      ].join("\n")
    );
    process.exit(1);
  }

  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });

  try {
    await client.connect();
  } catch (err) {
    // The "Direct connection" string (db.[ref].supabase.co) only works on
    // networks with IPv6. The "Session pooler" string works everywhere.
    if (["ENOTFOUND", "ENETUNREACH", "EHOSTUNREACH", "ETIMEDOUT"].includes(err.code)) {
      throw new Error(
        [
          `Could not reach the database (${err.code}).`,
          "DATABASE_URL must be the Session pooler connection string, not the Direct connection one.",
          "Find it in the Supabase Dashboard → Settings → Database → Connection string → URI",
          "(Session mode, port 5432). It looks like:",
          "postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres",
        ].join("\n")
      );
    }
    throw err;
  }

  try {
    await client.query(fs.readFileSync(SQL_FILE, "utf8"));
    console.log("Migration complete: jobs, sources, and messages tables are ready.");
  } finally {
    await client.end();
  }
}

module.exports = { migrate };

// Allows `node migrate.js`.
if (require.main === module) {
  require("./env").loadEnv([]);
  migrate().catch((err) => {
    console.error(`Migration failed: ${err.message}`);
    process.exit(1);
  });
}
