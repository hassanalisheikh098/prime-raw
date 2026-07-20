import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

// Returns the signed-in user's profile, or redirects to /login if not signed in.
// The user id comes from the middleware, which already validated it against the
// Supabase auth server (getUser) on this same request — so there's no second
// network round-trip here. The id header is stripped from client input in
// middleware, so it can't be spoofed, and the users query is still RLS-protected.
export async function requireProfile(): Promise<Profile> {
  const userId = headers().get("x-user-id");
  if (!userId) redirect("/login");

  const supabase = createClient();
  const { data: profile } = await supabase
    .from("users")
    .select("id, name, email, role, factory_id")
    .eq("id", userId)
    .single();

  // Signed in with auth but no profile row yet — treat as unprovisioned.
  if (!profile) redirect("/login?error=no-profile");

  return profile as Profile;
}
