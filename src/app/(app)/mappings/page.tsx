import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { MappingsClient } from "./MappingsClient";

export const dynamic = "force-dynamic";

export default async function MappingsPage() {
  const profile = await requireProfile();
  if (profile.role !== "owner") redirect("/dashboard");

  const supabase = createClient();
  const { data: pending } = await supabase
    .from("items")
    .select("id, sku, name, barcode, created_at")
    .eq("approved", false)
    .order("created_at", { ascending: false });

  return <MappingsClient pending={pending ?? []} />;
}
