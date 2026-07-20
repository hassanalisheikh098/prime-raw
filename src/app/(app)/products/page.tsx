import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ProductsClient } from "./ProductsClient";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const profile = await requireProfile();
  const supabase = createClient();

  const [{ data: items }, { data: materials }, { data: logIds }] = await Promise.all([
    supabase
      .from("items")
      .select(
        "id, sku, name, barcode, approved, created_at, item_raw_materials(raw_material_id, quantity_consumed_per_unit, raw_materials(name, unit))"
      )
      .order("created_at", { ascending: false }),
    supabase.from("raw_materials").select("id, name, unit").order("name"),
    supabase.from("production_logs").select("item_id"),
  ]);

  // all-time production count per product (RLS-scoped)
  const counts = new Map<string, number>();
  for (const l of (logIds ?? []) as { item_id: string }[]) {
    counts.set(l.item_id, (counts.get(l.item_id) ?? 0) + 1);
  }
  const withCounts = (items ?? []).map((it: any) => ({ ...it, produced: counts.get(it.id) ?? 0 }));

  return <ProductsClient items={withCounts as any} materials={materials ?? []} role={profile.role} />;
}
