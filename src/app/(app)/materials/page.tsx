import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { TopUpForm } from "./TopUpForm";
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

  const { data: stock } = await supabase
    .from("raw_material_stock")
    .select("total_quantity, factories(name), raw_materials(name, unit)")
    .order("factory_id");

  let factories: Factory[] = [];
  let materials: RawMaterial[] = [];
  if (profile.role === "owner") {
    const [{ data: f }, { data: m }] = await Promise.all([
      supabase.from("factories").select("id, name, location").order("name"),
      supabase.from("raw_materials").select("id, name, unit").order("name"),
    ]);
    factories = (f ?? []) as Factory[];
    materials = (m ?? []) as RawMaterial[];
  }

  const byFactory = new Map<string, StockRow[]>();
  for (const s of (stock ?? []) as unknown as StockRow[]) {
    const fname = s.factories?.name ?? "Factory";
    if (!byFactory.has(fname)) byFactory.set(fname, []);
    byFactory.get(fname)!.push(s);
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold">Raw Materials</h1>
        <p className="text-sm font-semibold text-brand-ink/50">
          {profile.role === "manager" ? "Your factory" : "All factories"} · current levels
        </p>
      </div>

      {profile.role === "owner" && <TopUpForm factories={factories} materials={materials} />}

      <section className="space-y-3">
        {[...byFactory.entries()].map(([fname, rows]) => (
          <div key={fname} className="card">
            <p className="mb-2 font-extrabold">{fname}</p>
            <ul className="divide-y divide-brand-ink/5">
              {rows.map((s, i) => (
                <li key={i} className="flex justify-between py-2 text-sm">
                  <span className="text-brand-ink/70">{s.raw_materials?.name}</span>
                  <span className={`font-bold ${s.total_quantity <= 0 ? "text-brand-orange" : ""}`}>
                    {Number(s.total_quantity).toLocaleString()} {s.raw_materials?.unit}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {byFactory.size === 0 && (
          <p className="card text-sm text-brand-ink/50">No raw material stock recorded yet.</p>
        )}
      </section>
    </div>
  );
}
