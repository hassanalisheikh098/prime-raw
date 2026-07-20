import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { TopUpForm } from "./TopUpForm";
import { AddMaterialForm } from "./AddMaterialForm";
import { StatCard } from "@/components/StatCard";
import { IconMaterials } from "@/components/icons";
import type { Factory, RawMaterial } from "@/lib/types";

export const dynamic = "force-dynamic";

type StockRow = {
  total_quantity: number;
  factories: { name: string } | null;
  raw_materials: { name: string; unit: string } | null;
};

export default async function MaterialsPage() {
  const profile = await requireProfile();
  const supabase = createClient();
  const isOwner = profile.role === "owner";

  const [{ data: stock }, { data: mats }, { data: facs }] = await Promise.all([
    supabase
      .from("raw_material_stock")
      .select("total_quantity, factories(name), raw_materials(name, unit)")
      .order("factory_id"),
    supabase.from("raw_materials").select("id, name, unit").order("name"),
    isOwner ? supabase.from("factories").select("id, name, location").order("name") : Promise.resolve({ data: [] }),
  ]);

  const materials = (mats ?? []) as RawMaterial[];
  const factories = (facs ?? []) as Factory[];
  const rows = (stock ?? []) as unknown as StockRow[];

  const outOfStock = rows.filter((r) => r.total_quantity <= 0).length;
  const factoryCount = new Set(rows.map((r) => r.factories?.name ?? "")).size;

  const byFactory = new Map<string, StockRow[]>();
  for (const s of rows) {
    const fname = s.factories?.name ?? "Factory";
    if (!byFactory.has(fname)) byFactory.set(fname, []);
    byFactory.get(fname)!.push(s);
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">Raw Materials</h1>
        <p className="text-sm font-semibold text-brand-ink/50">
          {profile.role === "manager" ? "Your factory" : "All factories"} · current stock levels
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <StatCard index={0} label="Materials" value={materials.length} tint="teal" icon={<IconMaterials className="h-5 w-5" />} />
        <StatCard index={1} label="Factories" value={factoryCount} tint="orange" icon={<IconMaterials className="h-5 w-5" />} />
        <StatCard index={2} label="Out of Stock" value={outOfStock} tint="rose" icon={<IconMaterials className="h-5 w-5" />} />
      </div>

      {isOwner && (
        <div className="space-y-3">
          <TopUpForm factories={factories} materials={materials} />
          <AddMaterialForm />
        </div>
      )}

      <section className="space-y-4">
        {[...byFactory.entries()].map(([fname, list]) => (
          <div key={fname} className="card p-0">
            <div className="flex items-center justify-between px-5 py-4">
              <p className="font-bold">{fname}</p>
              <span className="text-xs font-semibold text-brand-ink/40">{list.length} materials</span>
            </div>
            {/* Airy inventory table — horizontal rules only, generous padding */}
            <table className="w-full text-left">
              <thead>
                <tr className="border-t border-brand-line text-[11px] uppercase tracking-wide text-brand-ink/40">
                  <th className="px-5 py-2.5 font-bold">Material</th>
                  <th className="px-5 py-2.5 text-right font-bold">Stock level</th>
                  <th className="px-5 py-2.5 text-right font-bold">Status</th>
                </tr>
              </thead>
              <tbody>
                {list.map((s, i) => {
                  const status = stockStatus(s.total_quantity);
                  return (
                    <tr key={i} className="border-t border-brand-line transition-colors hover:bg-brand-cream">
                      <td className="px-5 py-4 font-semibold text-brand-ink">{s.raw_materials?.name}</td>
                      <td className="px-5 py-4 text-right text-base font-bold tabular-nums text-brand-ink">
                        {Number(s.total_quantity).toLocaleString()}{" "}
                        <span className="text-sm font-medium text-brand-ink/40">{s.raw_materials?.unit}</span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <span className={status.cls}>
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          {status.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ))}
        {byFactory.size === 0 && <p className="card text-sm text-brand-ink/50">No raw material stock recorded yet.</p>}
      </section>
    </div>
  );
}

// Reorder level for the "Low Stock" alert. A single tunable threshold for now;
// can be made per-material later without touching this view.
const LOW_STOCK = 25;

function stockStatus(qty: number): { label: string; cls: string } {
  if (qty <= 0) return { label: "Out of Stock", cls: "badge-low" };
  if (qty <= LOW_STOCK) return { label: "Low Stock", cls: "badge-low" };
  return { label: "In Stock", cls: "badge-ok" };
}
