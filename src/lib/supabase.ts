import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in environment');
}

// Recovery links land with `#...type=recovery` in the hash. supabase-js reads
// and clears that hash while it starts, so note it first: the app then sends
// the user to /contrasena to choose a new password instead of just logging in.
export const RECOVERY_FLAG = 'pp_password_recovery';
if (typeof window !== 'undefined' && window.location.hash.includes('type=recovery')) {
  sessionStorage.setItem(RECOVERY_FLAG, '1');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

supabase.auth.onAuthStateChange((event) => {
  if (event === 'PASSWORD_RECOVERY') sessionStorage.setItem(RECOVERY_FLAG, '1');
});
