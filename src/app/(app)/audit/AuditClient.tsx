"use client";

import { useCallback, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Scanner } from "@/components/Scanner";

type Result = {
  barcode: string;
  found: boolean;
  itemName?: string;
  factories?: { name: string; today: number; week: number }[];
};

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}
function weekAgo() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - 6);
  return d.toISOString();
}

export function AuditClient() {
  const supabase = useMemo(() => createClient(), []);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const check = useCallback(
    async (barcode: string) => {
      setBusy(true);
      setErr(null);
      const { data: item, error } = await supabase
        .from("items")
        .select("id, name")
        .eq("barcode", barcode)
        .maybeSingle();

      if (error) {
        setBusy(false);
        setErr(error.message);
        return;
      }
      if (!item) {
        setResult({ barcode, found: false });
        setBusy(false);
        return;
      }

      const { data: logs } = await supabase
        .from("production_logs")
        .select("factory_id, scanned_at, factories(name)")
        .eq("item_id", item.id)
        .gte("scanned_at", weekAgo());

      const todayIso = startOfToday();
      const map = new Map<string, { name: string; today: number; week: number }>();
      for (const l of (logs ?? []) as any[]) {
        const name = l.factories?.name ?? "Factory";
        if (!map.has(l.factory_id)) map.set(l.factory_id, { name, today: 0, week: 0 });
        const rec = map.get(l.factory_id)!;
        rec.week += 1;
        if (l.scanned_at >= todayIso) rec.today += 1;
      }

      setResult({ barcode, found: true, itemName: item.name, factories: [...map.values()] });
      setBusy(false);
    },
    [supabase]
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold">Spot-check</h1>
        <p className="text-sm font-semibold text-brand-ink/50">
          Plausibility check — confirms a barcode is a real product and shows recent totals.
        </p>
      </div>

      <Scanner onScan={check} cooldownMs={800} />

      {busy && <p className="text-center text-sm font-semibold text-brand-ink/50">Checking…</p>}
      {err && <p className="text-sm font-semibold text-brand-orange-dark">{err}</p>}

      {result && !result.found && (
        <div className="card border-brand-orange/30">
          <p className="font-extrabold text-brand-orange-dark">Not recognised</p>
          <p className="font-mono text-sm text-brand-ink/60">{result.barcode}</p>
          <p className="mt-1 text-sm text-brand-ink/70">
            No product maps to this barcode. It isn&apos;t a product this business has recorded.
          </p>
        </div>
      )}

      {result && result.found && (
        <div className="card">
          <div className="mb-2">
            <p className="text-lg font-extrabold">{result.itemName}</p>
            <p className="font-mono text-xs text-brand-ink/50">{result.barcode}</p>
          </div>
          <p className="mb-1 text-sm font-bold uppercase tracking-wide text-brand-ink/40">
            Recent production
          </p>
          {result.factories && result.factories.length > 0 ? (
            <ul className="divide-y divide-brand-ink/5">
              {result.factories.map((f) => (
                <li key={f.name} className="flex items-center justify-between py-2 text-sm">
                  <span className="text-brand-ink/70">{f.name}</span>
                  <span className="flex gap-3">
                    <span className="pill bg-brand-orange/10 text-brand-orange-dark">{f.today} today</span>
                    <span className="pill bg-brand-teal/10 text-brand-teal-dark">{f.week} / 7d</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-2 text-sm text-brand-ink/50">No production logged in the last 7 days.</p>
          )}
        </div>
      )}
    </div>
  );
}
