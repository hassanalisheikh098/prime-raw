import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ItemsClient } from "./ItemsClient";

export const dynamic = "force-dynamic";

export default async function ItemsPage() {
  const profile = await requireProfile();
  if (profile.role !== "owner") redirect("/dashboard");

  const supabase = createClient();
  const [{ data: items }, { data: materials }] = await Promise.all([
    supabase
      .from("items")
      .select(
        "id, sku, name, barcode, approved, item_raw_materials(raw_material_id, quantity_consumed_per_unit, raw_materials(name, unit))"
      )
      .order("created_at", { ascending: false }),
    supabase.from("raw_materials").select("id, name, unit").order("name"),
  ]);

  return <ItemsClient items={(items ?? []) as any} materials={materials ?? []} />;
}
