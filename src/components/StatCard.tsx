"use client";

import { CountUp } from "@/components/CountUp";

type Tint = "orange" | "teal" | "rose" | "amber";

const TINT: Record<Tint, { bg: string; fg: string }> = {
  orange: { bg: "bg-brand-orange/10", fg: "text-brand-orange" },
  teal: { bg: "bg-brand-teal/10", fg: "text-brand-teal" },
  rose: { bg: "bg-rose-100", fg: "text-rose-500" },
  amber: { bg: "bg-amber-100", fg: "text-amber-500" },
};

export function StatCard({
  label,
  value,
  icon,
  tint = "orange",
  prefix = "",
  suffix = "",
  decimals = 0,
  loading = false,
  index = 0,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tint?: Tint;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  loading?: boolean;
  index?: number;
}) {
  const t = TINT[tint];
  return (
    <div
      className="card animate-rise transition hover:-translate-y-0.5 hover:shadow-md"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-full ${t.bg} ${t.fg}`}>
        {icon}
      </div>
      {loading ? (
        <div className="shimmer h-8 w-20 rounded-md" />
      ) : (
        <p className="text-2xl font-extrabold tabular-nums text-brand-ink sm:text-3xl">
          <CountUp value={value} decimals={decimals} prefix={prefix} suffix={suffix} />
        </p>
      )}
      <p className="mt-1 text-sm font-semibold text-brand-ink/50">{label}</p>
    </div>
  );
}
