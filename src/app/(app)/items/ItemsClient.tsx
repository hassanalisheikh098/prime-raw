"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { RawMaterial } from "@/lib/types";

type FormulaLine = {
  raw_material_id: string;
  quantity_consumed_per_unit: number;
  raw_materials: { name: string; unit: string } | null;
};
type ItemRow = {
  id: string;
  sku: string | null;
  name: string;
  barcode: string;
  approved: boolean;
  item_raw_materials: FormulaLine[];
};

export function ItemsClient({ items, materials }: { items: ItemRow[]; materials: RawMaterial[] }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [err, setErr] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  // new item
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [barcode, setBarcode] = useState("");
  // new raw material
  const [rmName, setRmName] = useState("");
  const [rmUnit, setRmUnit] = useState("kg");

  async function run(fn: () => Promise<{ error: any }>) {
    setErr(null);
    const { error } = await fn();
    if (error) setErr(error.message);
    else router.refresh();
  }

  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !barcode.trim()) return;
    await run(async () => {
      const res = await supabase.from("items").insert({
        name: name.trim(),
        sku: sku.trim() || null,
        barcode: barcode.trim(),
        approved: true,
      });
      if (!res.error) {
        setName("");
        setSku("");
        setBarcode("");
      }
      return res;
    });
  }

  async function addRawMaterial(e: React.FormEvent) {
    e.preventDefault();
    if (!rmName.trim() || !rmUnit.trim()) return;
    await run(async () => {
      const res = await supabase.from("raw_materials").insert({ name: rmName.trim(), unit: rmUnit.trim() });
      if (!res.error) setRmName("");
      return res;
    });
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Items &amp; Formulas</h1>
      {err && <p className="rounded-xl bg-brand-orange/10 px-3 py-2 text-sm font-semibold text-brand-orange-dark">{err}</p>}

      {/* Add item */}
      <form onSubmit={addItem} className="card space-y-3">
        <p className="font-extrabold">Add product</p>
        <div>
          <label className="label">Product name</label>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="label">SKU</label>
            <input className="field" value={sku} onChange={(e) => setSku(e.target.value)} />
          </div>
          <div className="flex-1">
            <label className="label">Barcode (EAN-13)</label>
            <input className="field" inputMode="numeric" value={barcode} onChange={(e) => setBarcode(e.target.value)} required />
          </div>
        </div>
        <button className="btn-primary w-full">Add product</button>
      </form>

      {/* Items list with formula editors */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-brand-ink/40">Products</h2>
        {items.map((it) => (
          <div key={it.id} className="card">
            <button
              className="flex w-full items-center justify-between gap-2 text-left"
              onClick={() => setOpenId(openId === it.id ? null : it.id)}
            >
              <div className="min-w-0">
                <p className="truncate font-extrabold">{it.name}</p>
                <p className="font-mono text-xs text-brand-ink/50">
                  {it.barcode}{it.sku ? ` · ${it.sku}` : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {!it.approved && <span className="pill bg-brand-orange/10 text-brand-orange-dark">pending</span>}
                <span className="text-brand-ink/40">{openId === it.id ? "▲" : "▼"}</span>
              </div>
            </button>

            {openId === it.id && (
              <FormulaEditor item={it} materials={materials} onChange={() => router.refresh()} />
            )}
          </div>
        ))}
        {items.length === 0 && <p className="card text-sm text-brand-ink/50">No products yet.</p>}
      </section>

      {/* Raw materials management */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-brand-ink/40">Raw materials</h2>
        <form onSubmit={addRawMaterial} className="card space-y-3">
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="label">Name</label>
              <input className="field" value={rmName} onChange={(e) => setRmName(e.target.value)} required />
            </div>
            <div className="w-24">
              <label className="label">Unit</label>
              <input className="field" value={rmUnit} onChange={(e) => setRmUnit(e.target.value)} required />
            </div>
          </div>
          <button className="btn-teal w-full">Add raw material</button>
        </form>
        <div className="card">
          <ul className="divide-y divide-brand-ink/5">
            {materials.map((m) => (
              <li key={m.id} className="flex justify-between py-2 text-sm">
                <span className="font-semibold">{m.name}</span>
                <span className="text-brand-ink/50">{m.unit}</span>
              </li>
            ))}
            {materials.length === 0 && <li className="py-2 text-sm text-brand-ink/50">None yet.</li>}
          </ul>
        </div>
      </section>
    </div>
  );
}

function FormulaEditor({
  item,
  materials,
  onChange,
}: {
  item: ItemRow;
  materials: RawMaterial[];
  onChange: () => void;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [rawId, setRawId] = useState(materials[0]?.id ?? "");
  const [qty, setQty] = useState("");
  const [err, setErr] = useState<string | null>(null);

  async function addLine(e: React.FormEvent) {
    e.preventDefault();
    const q = parseFloat(qty);
    if (!rawId || !(q >= 0)) return;
    setErr(null);
    const { error } = await supabase
      .from("item_raw_materials")
      .upsert({ item_id: item.id, raw_material_id: rawId, quantity_consumed_per_unit: q });
    if (error) setErr(error.message);
    else {
      setQty("");
      onChange();
    }
  }

  async function removeLine(rid: string) {
    const { error } = await supabase
      .from("item_raw_materials")
      .delete()
      .eq("item_id", item.id)
      .eq("raw_material_id", rid);
    if (error) setErr(error.message);
    else onChange();
  }

  return (
    <div className="mt-3 border-t border-brand-ink/5 pt-3">
      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-brand-ink/40">
        Consumption per box
      </p>
      <ul className="mb-3 divide-y divide-brand-ink/5">
        {item.item_raw_materials.map((l) => (
          <li key={l.raw_material_id} className="flex items-center justify-between py-2 text-sm">
            <span className="text-brand-ink/70">{l.raw_materials?.name}</span>
            <span className="flex items-center gap-3">
              <span className="font-bold">
                {l.quantity_consumed_per_unit} {l.raw_materials?.unit}
              </span>
              <button
                onClick={() => removeLine(l.raw_material_id)}
                className="text-brand-orange-dark"
                aria-label="Remove"
              >
                ✕
              </button>
            </span>
          </li>
        ))}
        {item.item_raw_materials.length === 0 && (
          <li className="py-2 text-sm text-brand-ink/50">No materials in this formula yet.</li>
        )}
      </ul>

      <form onSubmit={addLine} className="flex items-end gap-2">
        <div className="flex-1">
          <label className="label">Material</label>
          <select className="field" value={rawId} onChange={(e) => setRawId(e.target.value)}>
            {materials.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </div>
        <div className="w-24">
          <label className="label">Qty</label>
          <input className="field" type="number" step="any" min="0" value={qty} onChange={(e) => setQty(e.target.value)} />
        </div>
        <button className="btn-ghost shrink-0">Add</button>
      </form>
      {err && <p className="mt-2 text-sm font-semibold text-brand-orange-dark">{err}</p>}
    </div>
  );
}
