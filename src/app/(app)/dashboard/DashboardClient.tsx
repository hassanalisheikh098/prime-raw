"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { DateRangePicker } from "@/components/DateRangePicker";
import { StatCard } from "@/components/StatCard";
import { TrendChart, type ChartPoint } from "@/components/TrendChart";
import { presetRange, eachDay, daysBetween, fmtDay, sameDay, type DateRange } from "@/lib/dates";
import type { Role } from "@/lib/types";
import { IconScan, IconItems, IconMaterials, IconAudit } from "@/components/icons";

type LogRow = { scanned_at: string; item_id: string; factory_id: string; items: { name: string } | null };

export function DashboardClient({ name, role }: { name: string; role: Role }) {
  const supabase = useMemo(() => createClient(), []);
  const [range, setRange] = useState<DateRange>(() => presetRange("week"));
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [flagCount, setFlagCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    (async () => {
      const fromIso = range.from.toISOString();
      const toIso = range.to.toISOString();
      const [logsRes, flagsRes] = await Promise.all([
        supabase
          .from("production_logs")
          .select("scanned_at, item_id, factory_id, items(name)")
          .gte("scanned_at", fromIso)
          .lte("scanned_at", toIso),
        supabase
          .from("scan_flags")
          .select("id", { count: "exact", head: true })
          .gte("created_at", fromIso)
          .lte("created_at", toIso),
      ]);
      if (cancelled) return;
      setLogs((logsRes.data ?? []) as unknown as LogRow[]);
      setFlagCount(flagsRes.count ?? 0);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [range, supabase]);

  // --- aggregates ---
  const totalBoxes = logs.length;
  const distinctProducts = new Set(logs.map((l) => l.item_id)).size;
  const distinctFactories = new Set(logs.map((l) => l.factory_id)).size;
  const days = daysBetween(range.from, range.to);
  const avgPerDay = totalBoxes / days;

  // chart: boxes per day across the range
  const chartData: ChartPoint[] = eachDay(range.from, range.to).map((d) => {
    const count = logs.filter((l) => sameDay(new Date(l.scanned_at), d)).length;
    const label = days <= 7 ? d.toLocaleDateString([], { weekday: "short" }) : fmtDay(d);
    return { label, value: count };
  });

  // product breakdown
  const products = new Map<string, number>();
  for (const l of logs) {
    const n = l.items?.name ?? "Unknown";
    products.set(n, (products.get(n) ?? 0) + 1);
  }
  const topProducts = [...products.entries()].sort((a, b) => b[1] - a[1]);

  const greeting = getGreeting();

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">{greeting}, {name}</h1>
          <p className="text-sm font-semibold text-brand-ink/50">
            Here&apos;s what&apos;s happening {role === "manager" ? "at your factory" : "across your factories"} today
          </p>
        </div>
        <DateRangePicker value={range} onChange={setRange} />
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard index={0} label="Boxes Produced" value={totalBoxes} loading={loading} tint="orange" icon={<IconItems className="h-5 w-5" />} />
        <StatCard index={1} label="Products Made" value={distinctProducts} loading={loading} tint="teal" icon={<IconScan className="h-5 w-5" />} />
        <StatCard index={2} label={role === "manager" ? "Avg / Day" : "Factories Active"} value={role === "manager" ? avgPerDay : distinctFactories} decimals={role === "manager" ? 1 : 0} loading={loading} tint="amber" icon={<IconMaterials className="h-5 w-5" />} />
        <StatCard index={3} label="Rapid-repeat Flags" value={flagCount} loading={loading} tint="rose" icon={<IconAudit className="h-5 w-5" />} />
      </div>

      {/* Chart */}
      <div className="card animate-rise" style={{ animationDelay: "160ms" }}>
        <div className="mb-2">
          <h2 className="text-lg font-extrabold">Production Trend</h2>
          <p className="text-sm text-brand-ink/50">Boxes produced over the selected period</p>
        </div>

        {loading ? (
          <div className="shimmer h-[260px] w-full rounded-xl" />
        ) : (
          <TrendChart data={chartData} height={260} />
        )}

        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-brand-line pt-4 text-center">
          <Summary value={totalBoxes} label="Total Boxes" />
          <Summary value={distinctProducts} label="Products" />
          <Summary value={avgPerDay} label="Avg / Day" decimals={1} />
        </div>
      </div>

      {/* Product breakdown */}
      <div className="card animate-rise" style={{ animationDelay: "220ms" }}>
        <h2 className="mb-2 text-lg font-extrabold">By Product</h2>
        {loading ? (
          <div className="space-y-2">
            <div className="shimmer h-6 w-full rounded" />
            <div className="shimmer h-6 w-3/4 rounded" />
          </div>
        ) : topProducts.length === 0 ? (
          <p className="py-3 text-sm text-brand-ink/50">No production logged in this period.</p>
        ) : (
          <ul className="space-y-3">
            {topProducts.map(([pname, count]) => {
              const pct = totalBoxes ? (count / totalBoxes) * 100 : 0;
              return (
                <li key={pname}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="font-semibold text-brand-ink/80">{pname}</span>
                    <span className="font-bold tabular-nums">{count}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-brand-line">
                    <div
                      className="h-full rounded-full bg-brand-orange transition-[width] duration-700 ease-out"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function Summary({ value, label, decimals = 0 }: { value: number; label: string; decimals?: number }) {
  return (
    <div>
      <p className="text-xl font-extrabold tabular-nums sm:text-2xl">
        {value.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      </p>
      <p className="text-xs font-semibold text-brand-ink/50">{label}</p>
    </div>
  );
}

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}
