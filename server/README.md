# Jobbook server

The backend for Jobbook: an Express API on port 3101 that stores jobs, sources, and chat messages in Supabase. It was built by Sprint Zero at MVP level and follows `docs/api-contract.md` exactly.

## Setup

Run every command below from the `server/` folder. Run `npm install` once before you start.

1. **Create a Supabase project** at supabase.com and enable email auth (Authentication → Providers → Email).

2. **Copy credentials** — copy `server/.env.example` to `server/.env` and fill in four values:
   - `SUPABASE_URL` — from Settings → API → Project URL
   - `SUPABASE_PUBLISHABLE_KEY` — from Settings → API Keys (anon/public key)
   - `SUPABASE_SECRET_KEY` — from Settings → API Keys (service_role key)
   - `DATABASE_URL` — from Settings → Database → Connection string → URI (Session mode, port 5432). It looks like `postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres`

   If `server/.env` is missing and the project root has a filled-in `.env`, the server copies that file for you.

3. **Migrate and seed** — run `node seed.js`. This creates the database tables automatically, then creates a demo user and populates sample records. Credentials are printed to stdout.

4. **Start the server** — run `node index.js` (or `npm start`). The server listens on port 3101.

Check that it is up by opening `http://localhost:3101/api/health`.

## Demo user

The seed script creates one user and two sample jobs (a council cleaning tender and a set of customer interview notes).

- Email: `demo@jobbook-demo.com`
- Password: `Jobbook-Demo-2026`

You can run `node seed.js` as often as you like. Each run resets the two sample jobs and leaves any other jobs alone.

## Answer engine

Answers come from one of two engines. `GET /api/health` tells you which one is active.

- **Built-in** (the default). No outside calls. It finds the passages in the job's sources that match the question and lays them out in the job's output style.
- **Claude**. Add `ANTHROPIC_API_KEY` to `server/.env` and restart the server. You can also set `ANTHROPIC_MODEL` to use a different model. If a Claude call fails, that one answer comes from the built-in engine instead.

## Files

```
server/
  index.js              Express entry point: CORS, routes, error handling
  env.js                loads server/.env and stops if credentials are missing
  supabase.js           Supabase clients (per-user for routes, admin for the seed)
  middleware/
    auth.js             checks the Supabase token on every /api/jobs request
    loadJob.js          loads the job named in the address, or answers 404
  routes/
    health.js           GET /api/health
    jobs.js             /api/jobs and /api/jobs/:jobId
    sources.js          /api/jobs/:jobId/sources
    messages.js         /api/jobs/:jobId/messages
    export.js           GET /api/jobs/:jobId/export
  lib/
    answerEngine.js     all answer logic (Claude and built-in)
    outputStyles.js     the four output styles
    http.js             shared helpers: errors, input checks, response shapes
  migrations/
    001_init.sql        tables and row-level security rules
  migrate.js            runs 001_init.sql using DATABASE_URL
  seed.js               runs the migration, then creates the demo user and sample data
  seedData.js           the sample jobs and sources
```

## How data stays private

Every request to `/api/jobs` must carry a Supabase access token (`Authorization: Bearer <token>`). The server checks the token against the project's public signing keys, then talks to Supabase as that user. Row-level security rules in the database make sure a user can only read and change their own rows. The secret key is used only by `seed.js`.
