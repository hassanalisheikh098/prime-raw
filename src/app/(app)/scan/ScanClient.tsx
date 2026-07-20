"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Scanner } from "@/components/Scanner";
import type { Factory, Role } from "@/lib/types";

type Feed = {
  id: number;
  barcode: string;
  itemName: string;
  rapid: boolean;
  pending: boolean;
  at: string;
};

// What the confirmation dialog is currently asking about.
type Pending =
  | { kind: "known"; barcode: string; itemName: string }
  | { kind: "unknown"; barcode: string }
  | null;

export function ScanClient({
  role,
  factoryId,
  factories,
}: {
  role: Role;
  factoryId: string | null;
  factories: Factory[];
}) {
  const supabase = useMemo(() => createClient(), []);
  const [selectedFactory, setSelectedFactory] = useState<string>(
    factoryId ?? factories[0]?.id ?? ""
  );
  const [feed, setFeed] = useState<Feed[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [newName, setNewName] = useState("");
  const [newSku, setNewSku] = useState("");
  const seqRef = useRef(0);
  // Suppress the just-handled barcode briefly so the same box in-frame doesn't re-prompt.
  const handledRef = useRef<{ code: string; at: number }>({ code: "", at: 0 });

  const activeFactory = role === "manager" ? factoryId : selectedFactory;

  function pushFeed(barcode: string, itemName: string, rapid: boolean, isPending: boolean) {
    setFeed((f) => [
      {
        id: ++seqRef.current,
        barcode,
        itemName,
        rapid,
        pending: isPending,
        at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      },
      ...f,
    ]);
    handledRef.current = { code: barcode, at: Date.now() };
  }

  // Step 1: a box is detected → identify the product and open a confirmation.
  const onDetected = useCallback(
    async (barcode: string) => {
      if (!activeFactory) {
        setError("Select a factory first.");
        return;
      }
      // ignore the same barcode again right after handling it
      const h = handledRef.current;
      if (barcode === h.code && Date.now() - h.at < 2000) return;

      setError(null);
      setBusy(true);
      const { data: item, error } = await supabase
        .from("items")
        .select("name, active")
        .eq("barcode", barcode)
        .maybeSingle();
      setBusy(false);

      if (error) {
        setError(error.message);
        return;
      }
      if (!item) {
        setPending({ kind: "unknown", barcode });
        return;
      }
      if (item.active === false) {
        setError(`"${item.name}" is archived — restore it on the Products page to log production.`);
        return;
      }
      setPending({ kind: "known", barcode, itemName: item.name });
    },
    [activeFactory, supabase]
  );

  // Step 2a: confirm a known product → log it.
  async function confirmAdd() {
    if (!pending || pending.kind !== "known" || !activeFactory) return;
    setBusy(true);
    setError(null);
    const { data, error } = await supabase.rpc("log_production", {
      p_barcode: pending.barcode,
      p_factory_id: activeFactory,
    });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    if (data?.status !== "logged") {
      setError(
        data?.status === "inactive"
          ? `"${data.item_name}" is archived — restore it to log production.`
          : "Could not log this scan."
      );
      setPending(null);
      return;
    }
    pushFeed(pending.barcode, data.item_name ?? pending.itemName, data.rapid_repeat, data.approved === false);
    setPending(null);
  }

  // Step 2b: unknown barcode → name it, then log it.
  async function saveNewAndAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!pending || pending.kind !== "unknown" || !newName.trim() || !activeFactory) return;
    setBusy(true);
    setError(null);
    const { error: mapErr } = await supabase.rpc("map_barcode", {
      p_barcode: pending.barcode,
      p_name: newName.trim(),
      p_sku: newSku.trim() || null,
    });
    if (mapErr) {
      setBusy(false);
      setError(mapErr.message);
      return;
    }
    const { data, error } = await supabase.rpc("log_production", {
      p_barcode: pending.barcode,
      p_factory_id: activeFactory,
    });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    pushFeed(pending.barcode, data.item_name ?? newName.trim(), data.rapid_repeat, data.approved === false);
    setNewName("");
    setNewSku("");
    setPending(null);
  }

  function cancel() {
    // mark as handled so the same box doesn't instantly re-prompt on resume
    if (pending) handledRef.current = { code: pending.barcode, at: Date.now() };
    setPending(null);
    setNewName("");
    setNewSku("");
  }

  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between">
        <h1 className="text-2xl font-extrabold">Log Production</h1>
        <span className="pill bg-brand-teal/10 text-brand-teal-dark">{feed.length} added</span>
      </div>

      {role === "owner" && (
        <div>
          <label className="label">Factory</label>
          <select
            className="field"
            value={selectedFactory}
            onChange={(e) => setSelectedFactory(e.target.value)}
          >
            {factories.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        </div>
      )}

      {/* Camera stays live; it's paused while a confirmation is open. */}
      <Scanner onScan={onDetected} paused={pending !== null} />

      {error && (
        <p className="rounded-xl bg-brand-orange/10 px-3 py-2 text-sm font-semibold text-brand-orange-dark">
          {error}
        </p>
      )}

      {/* Live session feed */}
      {feed.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-wide text-brand-ink/40">This session</h2>
          {feed.map((r) => (
            <div key={r.id} className="card flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate font-bold">{r.itemName}</p>
                <p className="font-mono text-xs text-brand-ink/50">{r.barcode} · {r.at}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                {r.rapid && <span className="pill bg-brand-orange/10 text-brand-orange-dark">rapid repeat</span>}
                {r.pending && <span className="pill bg-brand-teal/10 text-brand-teal-dark">pending review</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ---- Confirmation popup ---- */}
      {pending && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            {pending.kind === "known" ? (
              <>
                <p className="text-sm font-semibold text-brand-ink/50">Product detected</p>
                <p className="mt-1 text-2xl font-extrabold">{pending.itemName}</p>
                <p className="mt-1 font-mono text-xs text-brand-ink/50">{pending.barcode}</p>
                <p className="mt-4 text-base font-bold">Add one box to production?</p>
                <div className="mt-4 flex gap-2">
                  <button className="btn-ghost flex-1" onClick={cancel} disabled={busy}>
                    Cancel
                  </button>
                  <button className="btn-primary flex-1" onClick={confirmAdd} disabled={busy}>
                    {busy ? "Adding…" : "Add"}
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={saveNewAndAdd}>
                <p className="text-sm font-semibold text-brand-orange-dark">New barcode</p>
                <p className="mt-1 font-mono text-xs text-brand-ink/50">{pending.barcode}</p>
                <p className="mt-3 text-sm text-brand-ink/70">
                  Not mapped yet. Name the product to keep working — the owner will review it.
                </p>
                <div className="mt-3">
                  <label className="label">Product name</label>
                  <input className="field" placeholder="e.g. Chicken & Apple" autoFocus value={newName} onChange={(e) => setNewName(e.target.value)} required />
                </div>
                <div className="mt-2">
                  <label className="label">SKU (optional)</label>
                  <input className="field" placeholder="e.g. PR-CHK-APL" value={newSku} onChange={(e) => setNewSku(e.target.value)} />
                </div>
                <div className="mt-4 flex gap-2">
                  <button type="button" className="btn-ghost flex-1" onClick={cancel} disabled={busy}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary flex-1" disabled={busy}>
                    {busy ? "Saving…" : "Save & add"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
