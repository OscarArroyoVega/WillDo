// Loads gateway/.env before anything else runs.
// If gateway/.env is missing, it is copied from the .env at the project root.
// The server never starts with missing credentials.

const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");

const SERVER_ENV = path.join(__dirname, ".env");
const ROOT_ENV = path.join(__dirname, "..", ".env");

const SUPABASE_KEYS = ["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY"];

function fail(message) {
  console.error(message);
  process.exit(1);
}

function copyRootEnvIfNeeded() {
  if (fs.existsSync(SERVER_ENV)) return;

  if (fs.existsSync(ROOT_ENV)) {
    const rootValues = dotenv.parse(fs.readFileSync(ROOT_ENV));
    const hasAllKeys = SUPABASE_KEYS.every((key) => rootValues[key]);
    if (hasAllKeys) {
      fs.copyFileSync(ROOT_ENV, SERVER_ENV);
      console.log("Copied the project root .env to gateway/.env.");
      return;
    }
  }

  fail(
    "ERROR: gateway/.env is missing. Copy .env.example to gateway/.env and fill in your Supabase credentials."
  );
}

// requiredKeys: the keys this script cannot run without.
function loadEnv(requiredKeys = ["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY"]) {
  copyRootEnvIfNeeded();
  dotenv.config({ path: SERVER_ENV, quiet: true });
  // Values that gateway/.env does not have are taken from the .env at the
  // project root, if there is one. gateway/.env always wins.
  if (fs.existsSync(ROOT_ENV)) dotenv.config({ path: ROOT_ENV, quiet: true });

  const missing = requiredKeys.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    fail(`ERROR: gateway/.env is missing a value for: ${missing.join(", ")}. See gateway/.env.example.`);
  }
}

module.exports = { loadEnv };
