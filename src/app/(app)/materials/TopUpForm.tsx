"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Factory, RawMaterial } from "@/lib/types";

export function TopUpForm({
  factories,
  materials,
}: {
  factories: Factory[];
  materials: RawMaterial[];
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [factory, setFactory] = useState(factories[0]?.id ?? "");
  const [material, setMaterial] = useState(materials[0]?.id ?? "");
  const [qty, setQty] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const quantity = parseFloat(qty);
    if (!factory || !material || !(quantity > 0)) {
      setErr("Pick a factory, material and a positive quantity.");
      return;
    }
    setBusy(true);
    setErr(null);
    setMsg(null);
    const { error } = await supabase.rpc("top_up_material", {
      p_factory_id: factory,
      p_raw_material_id: material,
      p_quantity: quantity,
    });
    setBusy(false);
    if (error) {
      setErr(error.message);
      return;
    }
    setMsg("Stock topped up.");
    setQty("");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="card space-y-3">
      <p className="font-extrabold">Top up raw material</p>
      <div>
        <label className="label">Factory</label>
        <select className="field" value={factory} onChange={(e) => setFactory(e.target.value)}>
          {factories.map((f) => (
            <option key={f.id} value={f.id}>{f.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">Raw material</label>
        <select className="field" value={material} onChange={(e) => setMaterial(e.target.value)}>
          {materials.map((m) => (
            <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">Quantity received</label>
        <input
          className="field"
          type="number"
          inputMode="decimal"
          step="any"
          min="0"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
        />
      </div>
      {err && <p className="text-sm font-semibold text-brand-orange-dark">{err}</p>}
      {msg && <p className="text-sm font-semibold text-brand-teal-dark">{msg}</p>}
      <button className="btn-primary w-full" disabled={busy}>
        {busy ? "Saving…" : "Add stock"}
      </button>
    </form>
  );
}
