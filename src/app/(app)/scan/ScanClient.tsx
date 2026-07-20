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
  const [unknown, setUnknown] = useState<string | null>(null); // barcode awaiting mapping
  const [newName, setNewName] = useState("");
  const [newSku, setNewSku] = useState("");

  const activeFactory = role === "manager" ? factoryId : selectedFactory;
  const seqRef = useRef(0);

  const logProduction = useCallback(
    async (barcode: string) => {
      if (!activeFactory) {
        setError("Select a factory first.");
        return;
      }
      setBusy(true);
      setError(null);
      const { data, error } = await supabase.rpc("log_production", {
        p_barcode: barcode,
        p_factory_id: activeFactory,
      });
      setBusy(false);

      if (error) {
        setError(error.message);
        return;
      }
      if (data?.status === "unknown") {
        setUnknown(barcode);
        return;
      }
      setFeed((f) => [
        {
          id: ++seqRef.current,
          barcode,
          itemName: data.item_name,
          rapid: data.rapid_repeat,
          pending: data.approved === false,
          at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        },
        ...f,
      ]);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeFactory, supabase]
  );

  async function saveMapping(e: React.FormEvent) {
    e.preventDefault();
    if (!unknown || !newName.trim()) return;
    setBusy(true);
    setError(null);
    const { error } = await supabase.rpc("map_barcode", {
      p_barcode: unknown,
      p_name: newName.trim(),
      p_sku: newSku.trim() || null,
    });
    if (error) {
      setBusy(false);
      setError(error.message);
      return;
    }
    const barcode = unknown;
    setUnknown(null);
    setNewName("");
    setNewSku("");
    setBusy(false);
    await logProduction(barcode); // now recognised — log it
  }

  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between">
        <h1 className="text-2xl font-extrabold">Log Production</h1>
        <span className="pill bg-brand-teal/10 text-brand-teal-dark">{feed.length} scanned</span>
      </div>

      {/* Owner picks the factory; manager is fixed to their own. */}
      {role === "owner" && (
        <div>
          <label className="label">Factory</label>
          <select
            className="field"
            value={selectedFactory}
            onChange={(e) => setSelectedFactory(e.target.value)}
          >
            {factories.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {unknown ? (
        <form onSubmit={saveMapping} className="card space-y-3 border-brand-orange/30">
          <div>
            <p className="font-extrabold">New barcode</p>
            <p className="font-mono text-sm text-brand-ink/60">{unknown}</p>
          </div>
          <p className="text-sm text-brand-ink/70">
            This barcode isn&apos;t mapped yet. Name the product to keep working — the owner
            will review it.
          </p>
          <div>
            <label className="label">Product name</label>
            <input className="field" autoFocus value={newName} onChange={(e) => setNewName(e.target.value)} required />
          </div>
          <div>
            <label className="label">SKU (optional)</label>
            <input className="field" value={newSku} onChange={(e) => setNewSku(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn-ghost flex-1" onClick={() => setUnknown(null)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary flex-1" disabled={busy}>
              Save &amp; log
            </button>
          </div>
        </form>
      ) : (
        <Scanner onScan={logProduction} />
      )}

      {busy && <p className="text-center text-sm font-semibold text-brand-ink/50">Working…</p>}
      {error && (
        <p className="rounded-xl bg-brand-orange/10 px-3 py-2 text-sm font-semibold text-brand-orange-dark">
          {error}
        </p>
      )}

      {/* Live scan feed for this session */}
      {feed.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-wide text-brand-ink/40">
            This session
          </h2>
          {feed.map((r) => (
            <div key={r.id} className="card flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate font-bold">{r.itemName}</p>
                <p className="font-mono text-xs text-brand-ink/50">
                  {r.barcode} · {r.at}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                {r.rapid && (
                  <span className="pill bg-brand-orange/10 text-brand-orange-dark">rapid repeat</span>
                )}
                {r.pending && (
                  <span className="pill bg-brand-teal/10 text-brand-teal-dark">pending review</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
