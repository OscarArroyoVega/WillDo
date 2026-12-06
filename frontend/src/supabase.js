import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY. Add both to frontend/.env and restart the dev server.'
  );
}

// One Supabase client for the whole browser app. It uses the publishable key,
// which is safe to ship to the browser. It keeps the session in local storage
// so a reload does not log the user out.
export const supabase = createClient(supabaseUrl, supabaseKey);
