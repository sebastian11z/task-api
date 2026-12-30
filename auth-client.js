const { createClient } = require('@supabase/supabase-js');

function createAuth() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_KEY;
  if (!url || !key) throw new Error('Configure SUPABASE_URL and SUPABASE_KEY.');
  // Each request gets its own client because password sign-in changes SDK session state.
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  }).auth;
}

module.exports = { createAuth };
