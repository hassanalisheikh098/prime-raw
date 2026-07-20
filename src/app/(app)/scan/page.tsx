import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ScanClient } from "./ScanClient";
import type { Factory } from "@/lib/types";

export default async function ScanPage() {
  const profile = await requireProfile();
  if (profile.role === "auditor") redirect("/audit");

  const supabase = createClient();
  const { data: factories } = await supabase
    .from("factories")
    .select("id, name, location")
    .order("name");

  return (
    <ScanClient
      role={profile.role}
      factoryId={profile.factory_id}
      factories={(factories ?? []) as Factory[]}
    />
  );
}
