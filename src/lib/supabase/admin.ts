import { createClient } from "@supabase/supabase-js";

// Service-role client. SERVER-ONLY. Bypasses RLS — used solely for owner-driven
// account creation (creating an auth user + its profile row).
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}
