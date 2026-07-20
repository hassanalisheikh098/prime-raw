import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function startOfToday(): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}
function daysAgo(n: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

export default async function DashboardPage() {
  const profile = await requireProfile();
  const supabase = createClient();
  const scoped = profile.role === "manager"; // RLS already scopes, this is just for copy

  // Today's production (RLS scopes rows to the caller automatically)
  const { data: todayLogs } = await supabase
    .from("production_logs")
    .select("factory_id, factories(name), items(name)")
    .gte("scanned_at", startOfToday());

  // 7-day trend
  const { data: weekLogs } = await supabase
    .from("production_logs")
    .select("scanned_at")
    .gte("scanned_at", daysAgo(6));

  // Raw material levels
  const { data: stock } = await supabase
    .from("raw_material_stock")
    .select("total_quantity, factories(name), raw_materials(name, unit)")
    .order("factory_id");

  // Rapid-repeat flags today
  const { data: flags } = await supabase
    .from("scan_flags")
    .select("id, factories(name)")
    .gte("created_at", startOfToday());

  // Pending manager-created mappings (owner only)
  let pendingCount = 0;
  if (profile.role === "owner") {
    const { count } = await supabase
      .from("items")
      .select("id", { count: "exact", head: true })
      .eq("approved", false);
    pendingCount = count ?? 0;
  }

  // --- aggregate -----------------------------------------------------------
  type Row = { factory_id: string; factories: { name: string } | null; items: { name: string } | null };
  const byFactory = new Map<string, { name: string; total: number; products: Map<string, number> }>();
  for (const l of (todayLogs ?? []) as unknown as Row[]) {
    const key = l.factory_id;
    const fname = l.factories?.name ?? "Factory";
    if (!byFactory.has(key)) byFactory.set(key, { name: fname, total: 0, products: new Map() });
    const rec = byFactory.get(key)!;
    rec.total += 1;
    const pname = l.items?.name ?? "Unknown";
    rec.products.set(pname, (rec.products.get(pname) ?? 0) + 1);
  }
  const todayTotal = (todayLogs ?? []).length;

  // trend buckets (last 7 days)
  const buckets: { label: string; count: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const next = new Date(d);
    next.setDate(d.getDate() + 1);
    const count = (weekLogs ?? []).filter((w: any) => {
      const t = new Date(w.scanned_at).getTime();
      return t >= d.getTime() && t < next.getTime();
    }).length;
    buckets.push({ label: d.toLocaleDateString([], { weekday: "short" }), count });
  }
  const maxBucket = Math.max(1, ...buckets.map((b) => b.count));

  // stock grouped by factory
  type StockRow = { total_quantity: number; factories: { name: string } | null; raw_materials: { name: string; unit: string } | null };
  const stockByFactory = new Map<string, StockRow[]>();
  for (const s of (stock ?? []) as unknown as StockRow[]) {
    const fname = s.factories?.name ?? "Factory";
    if (!stockByFactory.has(fname)) stockByFactory.set(fname, []);
    stockByFactory.get(fname)!.push(s);
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold">Dashboard</h1>
        <p className="text-sm font-semibold text-brand-ink/50">
          {scoped ? "Your factory" : "All factories"} · today
        </p>
      </div>

      {/* Headline stats */}
      <div className="grid grid-cols-2 gap-3">
        <div className="card">
          <p className="text-3xl font-extrabold text-brand-orange">{todayTotal}</p>
          <p className="text-sm font-semibold text-brand-ink/60">Boxes today</p>
        </div>
        <div className="card">
          <p className="text-3xl font-extrabold text-brand-teal">{flags?.length ?? 0}</p>
          <p className="text-sm font-semibold text-brand-ink/60">Rapid-repeat flags</p>
        </div>
      </div>

      {/* Owner: pending mappings nudge */}
      {profile.role === "owner" && pendingCount > 0 && (
        <Link href="/mappings" className="card flex items-center justify-between border-brand-orange/30">
          <span className="font-bold">{pendingCount} barcode mapping(s) awaiting review</span>
          <span className="pill bg-brand-orange/10 text-brand-orange-dark">Review →</span>
        </Link>
      )}

      {/* Today by factory / product */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-brand-ink/40">
          Production today
        </h2>
        {byFactory.size === 0 && (
          <p className="card text-sm text-brand-ink/50">No production logged yet today.</p>
        )}
        {[...byFactory.values()].map((f) => (
          <div key={f.name} className="card">
            <div className="mb-2 flex items-center justify-between">
              <p className="font-extrabold">{f.name}</p>
              <span className="pill bg-brand-orange/10 text-brand-orange-dark">{f.total} boxes</span>
            </div>
            <ul className="divide-y divide-brand-ink/5">
              {[...f.products.entries()].map(([name, count]) => (
                <li key={name} className="flex justify-between py-1.5 text-sm">
                  <span className="text-brand-ink/70">{name}</span>
                  <span className="font-bold">{count}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      {/* 7-day trend */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-brand-ink/40">
          Last 7 days
        </h2>
        <div className="card">
          <div className="flex items-end justify-between gap-2" style={{ height: 96 }}>
            {buckets.map((b, i) => (
              <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1">
                <span className="text-xs font-bold text-brand-ink/50">{b.count}</span>
                <div
                  className="w-full rounded-t-md bg-brand-teal"
                  style={{ height: `${(b.count / maxBucket) * 70}px`, minHeight: b.count ? 4 : 2, opacity: b.count ? 1 : 0.25 }}
                />
                <span className="text-[10px] font-semibold text-brand-ink/40">{b.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Raw material levels */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-brand-ink/40">
          Raw material levels
        </h2>
        {[...stockByFactory.entries()].map(([fname, rows]) => (
          <div key={fname} className="card">
            <p className="mb-2 font-extrabold">{fname}</p>
            <ul className="divide-y divide-brand-ink/5">
              {rows.map((s, i) => (
                <li key={i} className="flex justify-between py-1.5 text-sm">
                  <span className="text-brand-ink/70">{s.raw_materials?.name}</span>
                  <span className={`font-bold ${s.total_quantity <= 0 ? "text-brand-orange" : ""}`}>
                    {Number(s.total_quantity).toLocaleString()} {s.raw_materials?.unit}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {stockByFactory.size === 0 && (
          <p className="card text-sm text-brand-ink/50">No raw material stock recorded.</p>
        )}
      </section>
    </div>
  );
}
