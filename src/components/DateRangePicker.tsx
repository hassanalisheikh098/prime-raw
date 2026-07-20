"use client";

import { useState } from "react";
import {
  addMonths, eachDay, endOfDay, endOfMonth, fmtDayYear, fmtRange, presetRange,
  sameDay, startOfDay, startOfMonth, type DateRange, type RangeMode,
} from "@/lib/dates";

const DOW = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

export function DateRangePicker({
  value,
  onChange,
}: {
  value: DateRange;
  onChange: (r: DateRange) => void;
}) {
  const [open, setOpen] = useState(false);

  function pickPreset(mode: RangeMode) {
    if (mode === "custom") {
      setOpen(true);
      return;
    }
    onChange(presetRange(mode));
  }

  const pill = (active: boolean) =>
    `whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
      active ? "bg-brand-orange font-semibold text-white shadow-sm" : "text-brand-ink/50 hover:bg-brand-cream"
    }`;

  // Wrapper is NOT clipped; only the inner pill bar scrolls horizontally, so the
  // calendar popover can overflow below it.
  return (
    <div className="relative">
      <div className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-brand-line bg-white p-1 shadow-sm">
        <button className={pill(value.mode === "today")} onClick={() => pickPreset("today")}>Today</button>
        <button className={pill(value.mode === "week")} onClick={() => pickPreset("week")}>This Week</button>
        <button className={pill(value.mode === "month")} onClick={() => pickPreset("month")}>This Month</button>
        <button className={pill(value.mode === "custom")} onClick={() => pickPreset("custom")}>
          {value.mode === "custom" ? fmtRange(value.from, value.to) : "Custom Date"}
        </button>
      </div>

      {open && (
        <CustomPopover
          value={value}
          onClose={() => setOpen(false)}
          onApply={(from, to) => {
            onChange({ mode: "custom", from: startOfDay(from), to: endOfDay(to) });
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

function CustomPopover({
  value,
  onClose,
  onApply,
}: {
  value: DateRange;
  onClose: () => void;
  onApply: (from: Date, to: Date) => void;
}) {
  const [start, setStart] = useState<Date | null>(value.from);
  const [end, setEnd] = useState<Date | null>(value.to);
  const [leftMonth, setLeftMonth] = useState<Date>(startOfMonth(value.from));

  function clickDay(d: Date) {
    if (!start || (start && end)) {
      setStart(d);
      setEnd(null);
    } else if (d < start) {
      setStart(d);
    } else {
      setEnd(d);
    }
  }

  const rightMonth = addMonths(leftMonth, 1);

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="absolute left-0 top-12 z-50 w-[min(92vw,640px)] rounded-2xl border border-brand-line bg-white p-5 shadow-[0_24px_70px_-20px_rgba(28,36,33,0.4)] sm:left-auto sm:right-0">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-lg font-extrabold">Custom Date</p>
          <button onClick={onClose} className="text-brand-ink/40 hover:text-brand-ink">✕</button>
        </div>

        <div className="mb-4 flex items-center gap-3">
          <Field label="Start date" value={start ? fmtDayYear(start) : "—"} active />
          <span className="text-brand-ink/30">—</span>
          <Field label="End date" value={end ? fmtDayYear(end) : "—"} />
        </div>

        <div className="flex flex-col gap-6 sm:flex-row">
          <MonthGrid
            month={leftMonth}
            start={start}
            end={end}
            onPick={clickDay}
            onPrev={() => setLeftMonth(addMonths(leftMonth, -1))}
            showPrev
          />
          <MonthGrid
            month={rightMonth}
            start={start}
            end={end}
            onPick={clickDay}
            onNext={() => setLeftMonth(addMonths(leftMonth, 1))}
            showNext
          />
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-brand-line pt-4">
          <button
            className="text-sm font-bold text-brand-ink/50 hover:text-brand-ink"
            onClick={() => { setStart(null); setEnd(null); }}
          >
            Clear
          </button>
          <div className="flex gap-2">
            <button className="btn-ghost" onClick={onClose}>Cancel</button>
            <button
              className="btn-primary"
              disabled={!start}
              onClick={() => onApply(start!, end ?? start!)}
            >
              Apply
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

function Field({ label, value, active = false }: { label: string; value: string; active?: boolean }) {
  return (
    <div className={`flex-1 rounded-xl border-2 px-3 py-2 ${active ? "border-brand-orange bg-brand-orange/5" : "border-brand-ink/10"}`}>
      <p className="text-[10px] font-bold uppercase tracking-wide text-brand-ink/40">{label}</p>
      <p className="text-sm font-bold">{value}</p>
    </div>
  );
}

function MonthGrid({
  month, start, end, onPick, onPrev, onNext, showPrev, showNext,
}: {
  month: Date;
  start: Date | null;
  end: Date | null;
  onPick: (d: Date) => void;
  onPrev?: () => void;
  onNext?: () => void;
  showPrev?: boolean;
  showNext?: boolean;
}) {
  const first = startOfMonth(month);
  const last = endOfMonth(month);
  const leadBlanks = first.getDay(); // Sun-based grid
  const days = eachDay(first, last);

  const inRange = (d: Date) => start && end && d >= startOfDay(start) && d <= startOfDay(end);
  const isEdge = (d: Date) => (start && sameDay(d, start)) || (end && sameDay(d, end));

  return (
    <div className="flex-1">
      <div className="mb-2 flex items-center justify-between">
        <button onClick={onPrev} className={`px-2 text-brand-ink/40 ${showPrev ? "" : "invisible"}`}>‹</button>
        <p className="text-sm font-extrabold">{MONTHS[month.getMonth()]} {month.getFullYear()}</p>
        <button onClick={onNext} className={`px-2 text-brand-ink/40 ${showNext ? "" : "invisible"}`}>›</button>
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center">
        {DOW.map((d) => (
          <div key={d} className="text-[11px] font-bold text-brand-ink/30">{d}</div>
        ))}
        {Array.from({ length: leadBlanks }).map((_, i) => <div key={`b${i}`} />)}
        {days.map((d) => {
          const edge = isEdge(d);
          const between = inRange(d) && !edge;
          return (
            <button
              key={d.toISOString()}
              onClick={() => onPick(d)}
              className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold transition
                ${edge ? "bg-brand-ink text-white" : between ? "bg-brand-orange/15 text-brand-ink" : "hover:bg-brand-line text-brand-ink/80"}`}
            >
              {d.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

