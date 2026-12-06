// Applies versioned migrations to new and existing WillDo installations.
// Uses a direct Postgres connection (DATABASE_URL), because tables cannot be
// created through the Supabase JS client.
//
// Run on its own with `node migrate.js`, or let seed.js call it.

const fs = require("fs");
const path = require("path");
const { Client } = require("pg");

const directory = path.join(__dirname, "migrations");

async function migrate() {
  if (!process.env.DATABASE_URL) {
    console.error(
      [
        "ERROR: DATABASE_URL is not set in gateway/.env.",
        "Find it in the Supabase Dashboard → Settings → Database → Connection string → URI",
        "(Session mode, port 5432). It looks like:",
        "postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres",
      ].join("\n"),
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
        ].join("\n"),
      );
    }
    throw err;
  }

  try {
    await client.query("begin");
    await client.query("select pg_advisory_xact_lock(hashtext('willdo.migrations'))");
    await client.query(
      "create table if not exists willdo_schema_migrations (name text primary key)",
    );
    for (const name of fs
      .readdirSync(directory)
      .filter((name) => name.endsWith(".sql"))
      .sort()) {
      const applied = await client.query("select 1 from willdo_schema_migrations where name=$1", [
        name,
      ]);
      if (applied.rowCount) continue;
      await client.query(fs.readFileSync(path.join(directory, name), "utf8"));
      await client.query("insert into willdo_schema_migrations(name) values($1)", [name]);
    }
    await client.query("commit");
    console.log("Migration complete: project workspace is ready.");
  } catch (error) {
    await client.query("rollback");
    throw error;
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
