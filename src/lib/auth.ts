import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

// Returns the signed-in user's profile, or redirects to /login if not signed in.
export async function requireProfile(): Promise<Profile> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("users")
    .select("id, name, email, role, factory_id")
    .eq("id", user.id)
    .single();

  // Signed in with auth but no profile row yet — treat as unprovisioned.
  if (!profile) redirect("/login?error=no-profile");

  return profile as Profile;
}
