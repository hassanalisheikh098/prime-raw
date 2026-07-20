import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { UsersClient } from "./UsersClient";
import type { Factory } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const profile = await requireProfile();
  if (profile.role !== "owner") redirect("/dashboard");

  const supabase = createClient();
  const [{ data: users }, { data: factories }] = await Promise.all([
    supabase.from("users").select("id, name, email, role, factory_id, active").order("created_at"),
    supabase.from("factories").select("id, name, location").order("name"),
  ]);

  return (
    <UsersClient
      users={users ?? []}
      factories={(factories ?? []) as Factory[]}
      currentUserId={profile.id}
    />
  );
}
