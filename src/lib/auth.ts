import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

// Returns the signed-in user's profile, or redirects to /login if not signed in.
// The middleware already validated the session with getUser() on this same
// request, so here we read the session from the cookie locally (no extra network
// round-trip). The users query is still protected by RLS.
export async function requireProfile(): Promise<Profile> {
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.user) redirect("/login");

  const { data: profile } = await supabase
    .from("users")
    .select("id, name, email, role, factory_id")
    .eq("id", session.user.id)
    .single();

  // Signed in with auth but no profile row yet — treat as unprovisioned.
  if (!profile) redirect("/login?error=no-profile");

  return profile as Profile;
}
