"use client";

import { useMemo } from "react";

export type ChartPoint = { label: string; value: number };

// Responsive animated area+line chart drawn as raw SVG.
export function TrendChart({
  data,
  prefix = "",
  height = 260,
}: {
  data: ChartPoint[];
  prefix?: string;
  height?: number;
}) {
  const W = 1000;
  const H = 340;
  const padL = 54;
  const padR = 16;
  const padT = 20;
  const padB = 40;

  const { linePath, areaPath, points, ticks, xLabels, animKey } = useMemo(() => {
    const n = data.length;
    const maxVal = Math.max(1, ...data.map((d) => d.value));
    // nice ceiling for the y-axis
    const step = niceStep(maxVal);
    const top = Math.ceil(maxVal / step) * step || step;

    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const x = (i: number) => padL + (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW);
    const y = (v: number) => padT + plotH - (v / top) * plotH;

    const pts = data.map((d, i) => ({ x: x(i), y: y(d.value), ...d }));
    const line = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    const area =
      pts.length > 0
        ? `${line} L${pts[pts.length - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)} L${pts[0].x.toFixed(
            1
          )},${(padT + plotH).toFixed(1)} Z`
        : "";

    const tk: { y: number; v: number }[] = [];
    for (let v = 0; v <= top + 0.0001; v += step) tk.push({ y: y(v), v });

    // show at most ~8 x labels
    const stride = Math.max(1, Math.ceil(n / 8));
    const xl = pts.filter((_, i) => i % stride === 0 || i === n - 1).map((p) => ({ x: p.x, label: p.label }));

    return {
      linePath: line,
      areaPath: area,
      points: pts,
      ticks: tk,
      xLabels: xl,
      animKey: `${n}-${data.reduce((s, d) => s + d.value, 0)}`,
    };
  }, [data]);

  return (
    <svg
      key={animKey}
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      style={{ height }}
      preserveAspectRatio="none"
      role="img"
    >
      <defs>
        <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D2542F" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#D2542F" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* gridlines + y labels */}
      {ticks.map((t, i) => (
        <g key={i}>
          <line
            x1={padL}
            x2={W - padR}
            y1={t.y}
            y2={t.y}
            stroke="#000"
            strokeOpacity="0.06"
            strokeDasharray="4 6"
          />
          <text x={padL - 10} y={t.y + 4} textAnchor="end" fontSize="16" fill="#2B2B2B" fillOpacity="0.4">
            {prefix}
            {t.v.toLocaleString()}
          </text>
        </g>
      ))}

      {/* area */}
      {areaPath && <path d={areaPath} fill="url(#areaFill)" className="chart-area" />}

      {/* line */}
      {points.length > 1 && (
        <path
          d={linePath}
          fill="none"
          stroke="#D2542F"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          className="chart-line"
        />
      )}

      {/* dots */}
      {points.map((p, i) => (
        <circle
          key={i}
          cx={p.x}
          cy={p.y}
          r="5"
          fill="#fff"
          stroke="#D2542F"
          strokeWidth="3"
          className="chart-dot"
          style={{ animationDelay: `${300 + i * (600 / Math.max(1, points.length))}ms` }}
        >
          <title>{`${p.label}: ${prefix}${p.value.toLocaleString()}`}</title>
        </circle>
      ))}

      {/* x labels */}
      {xLabels.map((l, i) => (
        <text key={i} x={l.x} y={H - 12} textAnchor="middle" fontSize="15" fill="#2B2B2B" fillOpacity="0.45">
          {l.label}
        </text>
      ))}
    </svg>
  );
}

function niceStep(max: number): number {
  const rough = max / 4;
  const pow = Math.pow(10, Math.floor(Math.log10(rough || 1)));
  const candidates = [1, 2, 2.5, 5, 10].map((m) => m * pow);
  return candidates.find((c) => c >= rough) ?? pow * 10;
}
