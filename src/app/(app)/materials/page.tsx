import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { MaterialsActions } from "./MaterialsActions";
import { StatCard } from "@/components/StatCard";
import { IconMaterials } from "@/components/icons";
import { RAW_UNIT, type Factory } from "@/lib/types";

export const dynamic = "force-dynamic";

// Reorder level for the "Low Stock" alert (single tunable threshold).
const LOW_STOCK = 50;

function stockStatus(qty: number): { label: string; cls: string } {
  if (qty <= 0) return { label: "Out of Stock", cls: "badge-low" };
  if (qty <= LOW_STOCK) return { label: "Low Stock", cls: "badge-low" };
  return { label: "In Stock", cls: "badge-ok" };
}

export default async function MaterialsPage() {
  const profile = await requireProfile();
  const supabase = createClient();
  const isOwner = profile.role === "owner";

  // RLS scopes factories: managers see only their own.
  const { data: facs } = await supabase
    .from("factories")
    .select("id, name, location, raw_stock")
    .order("name");

  const factories = (facs ?? []) as Factory[];
  const totalStock = factories.reduce((s, f) => s + Number(f.raw_stock ?? 0), 0);
  const lowCount = factories.filter((f) => Number(f.raw_stock ?? 0) <= LOW_STOCK).length;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">Raw Material</h1>
        <p className="text-sm font-semibold text-brand-ink/50">
          {profile.role === "manager" ? "Your factory" : "All factories"} · current stock ({RAW_UNIT})
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <StatCard index={0} label={`Total Stock (${RAW_UNIT})`} value={totalStock} tint="teal" icon={<IconMaterials className="h-5 w-5" />} />
        <StatCard index={1} label="Factories" value={factories.length} tint="orange" icon={<IconMaterials className="h-5 w-5" />} />
        <StatCard index={2} label="Low / Out" value={lowCount} tint="rose" icon={<IconMaterials className="h-5 w-5" />} />
      </div>

      {isOwner && <MaterialsActions factories={factories} />}

      <div className="card overflow-hidden p-0">
        <div className="hidden grid-cols-[2fr_1fr_1fr] items-center gap-3 border-b border-brand-line px-5 py-3 text-[11px] font-bold uppercase tracking-wide text-brand-ink/40 sm:grid">
          <span>Factory</span>
          <span className="text-right">Stock ({RAW_UNIT})</span>
          <span className="text-right">Status</span>
        </div>
        {factories.map((f) => {
          const qty = Number(f.raw_stock ?? 0);
          const status = stockStatus(qty);
          return (
            <div key={f.id} className="grid grid-cols-[1.4fr_1fr_auto] items-center gap-3 border-b border-brand-line px-5 py-4 last:border-0 sm:grid-cols-[2fr_1fr_1fr]">
              <div className="min-w-0">
                <p className="truncate font-bold text-brand-ink">{f.name}</p>
                {f.location && <p className="truncate text-xs text-brand-ink/45">{f.location}</p>}
              </div>
              <p className={`text-right text-base font-bold tabular-nums ${qty <= 0 ? "text-brand-orange" : "text-brand-ink"}`}>
                {qty.toLocaleString()} <span className="text-sm font-medium text-brand-ink/40">{RAW_UNIT}</span>
              </p>
              <div className="text-right">
                <span className={status.cls}>
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  {status.label}
                </span>
              </div>
            </div>
          );
        })}
        {factories.length === 0 && (
          <p className="px-5 py-8 text-center text-sm text-brand-ink/50">No factories yet.</p>
        )}
      </div>
    </div>
  );
}
