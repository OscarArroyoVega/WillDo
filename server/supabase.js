// Supabase client setup.
//
// - supabaseForUser(token): publishable key + the signed-in user's token.
//   Route handlers use this. Row-level security then limits every read and
//   write to that user's own rows.
// - getAdminClient(): secret key. Used ONLY by seed.js. Never by route files.

const { createClient } = require("@supabase/supabase-js");

const NO_SESSION = { persistSession: false, autoRefreshToken: false };

function supabaseForUser(token) {
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_PUBLISHABLE_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: NO_SESSION,
  });
}

function getAdminClient() {
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
    auth: NO_SESSION,
  });
}

module.exports = { supabaseForUser, getAdminClient };
