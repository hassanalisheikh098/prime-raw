"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Modal } from "@/components/Modal";
import { IconMaterials } from "@/components/icons";
import { RAW_UNIT, type Factory } from "@/lib/types";

export function MaterialsActions({ factories }: { factories: Factory[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button className="btn-primary" onClick={() => setOpen(true)}>
        <IconMaterials className="h-5 w-5" /> Top up stock
      </button>
      <TopUpModal open={open} onClose={() => setOpen(false)} factories={factories} />
    </div>
  );
}

function TopUpModal({ open, onClose, factories }: { open: boolean; onClose: () => void; factories: Factory[] }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [factory, setFactory] = useState(factories[0]?.id ?? "");
  const [qty, setQty] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const quantity = parseFloat(qty);
    if (!factory || !(quantity > 0)) {
      setErr("Pick a factory and a positive quantity.");
      return;
    }
    setBusy(true);
    setErr(null);
    const { error } = await supabase.rpc("top_up_raw", { p_factory_id: factory, p_quantity: quantity });
    setBusy(false);
    if (error) {
      setErr(error.message);
      return;
    }
    setQty("");
    router.refresh();
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="Top up raw material">
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="label">Factory</label>
          <select className="field" value={factory} onChange={(e) => setFactory(e.target.value)}>
            {factories.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Quantity received ({RAW_UNIT})</label>
          <input className="field" placeholder="e.g. 500" type="number" inputMode="decimal" step="any" min="0" value={qty} onChange={(e) => setQty(e.target.value)} autoFocus />
        </div>
        {err && <p className="text-sm font-semibold text-brand-orange-dark">{err}</p>}
        <div className="flex gap-2 pt-1">
          <button type="button" className="btn-ghost flex-1" onClick={onClose}>Cancel</button>
          <button className="btn-primary flex-1" disabled={busy}>{busy ? "Saving…" : "Add stock"}</button>
        </div>
      </form>
    </Modal>
  );
}
