"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { StatCard } from "@/components/StatCard";
import { IconItems, IconReview, IconScan } from "@/components/icons";
import type { RawMaterial, Role } from "@/lib/types";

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
  produced: number;
  item_raw_materials: FormulaLine[];
};

export function ProductsClient({
  items,
  materials,
  role,
}: {
  items: ItemRow[];
  materials: RawMaterial[];
  role: Role;
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const isOwner = role === "owner";
  const [err, setErr] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [barcode, setBarcode] = useState("");

  const pending = items.filter((i) => !i.approved).length;
  const filtered = items.filter((i) =>
    [i.name, i.barcode, i.sku ?? ""].some((v) => v.toLowerCase().includes(query.toLowerCase()))
  );

  async function addProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !barcode.trim()) return;
    setErr(null);
    const { error } = await supabase.from("items").insert({
      name: name.trim(),
      sku: sku.trim() || null,
      barcode: barcode.trim(),
      approved: true,
    });
    if (error) setErr(error.message);
    else {
      setName(""); setSku(""); setBarcode(""); setAdding(false);
      router.refresh();
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">Products</h1>
          <p className="text-sm font-semibold text-brand-ink/50">Finished goods & their raw-material formulas</p>
        </div>
        {isOwner && (
          <button className="btn-primary" onClick={() => setAdding((v) => !v)}>
            {adding ? "Close" : "+ Add"}
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard index={0} label="Total Products" value={items.length} tint="orange" icon={<IconItems className="h-5 w-5" />} />
        <StatCard index={1} label="Total Produced" value={items.reduce((s, i) => s + i.produced, 0)} tint="teal" icon={<IconScan className="h-5 w-5" />} />
        {isOwner && (
          <StatCard index={2} label="Awaiting Review" value={pending} tint="rose" icon={<IconReview className="h-5 w-5" />} />
        )}
      </div>

      {err && <p className="rounded-xl bg-brand-orange/10 px-3 py-2 text-sm font-semibold text-brand-orange-dark">{err}</p>}

      {isOwner && adding && (
        <form onSubmit={addProduct} className="card animate-rise space-y-3">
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
              <label className="label">Barcode</label>
              <input className="field" inputMode="numeric" value={barcode} onChange={(e) => setBarcode(e.target.value)} required />
            </div>
          </div>
          <button className="btn-primary w-full">Save product</button>
        </form>
      )}

      <input
        className="field"
        placeholder="Search products…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      <div className="space-y-3">
        {filtered.map((it) => (
          <div key={it.id} className="card">
            <button
              className="flex w-full items-center justify-between gap-2 text-left"
              onClick={() => setOpenId(openId === it.id ? null : it.id)}
            >
              <div className="min-w-0">
                <p className="truncate font-extrabold">{it.name}</p>
                <p className="font-mono text-xs text-brand-ink/50">{it.barcode}{it.sku ? ` · ${it.sku}` : ""}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="pill bg-brand-teal/10 text-brand-teal-dark">{it.produced} made</span>
                {!it.approved && <span className="pill bg-brand-orange/10 text-brand-orange-dark">pending</span>}
                <span className="text-brand-ink/40">{openId === it.id ? "▲" : "▼"}</span>
              </div>
            </button>

            {openId === it.id &&
              (isOwner ? (
                <FormulaEditor item={it} materials={materials} onChange={() => router.refresh()} />
              ) : (
                <ReadonlyFormula item={it} />
              ))}
          </div>
        ))}
        {filtered.length === 0 && <p className="card text-sm text-brand-ink/50">No products found.</p>}
      </div>
    </div>
  );
}

function ReadonlyFormula({ item }: { item: ItemRow }) {
  return (
    <div className="mt-3 border-t border-brand-line pt-3">
      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-brand-ink/40">Consumption per box</p>
      <ul className="divide-y divide-brand-line">
        {item.item_raw_materials.map((l) => (
          <li key={l.raw_material_id} className="flex justify-between py-2 text-sm">
            <span className="text-brand-ink/70">{l.raw_materials?.name}</span>
            <span className="font-bold">{l.quantity_consumed_per_unit} {l.raw_materials?.unit}</span>
          </li>
        ))}
        {item.item_raw_materials.length === 0 && <li className="py-2 text-sm text-brand-ink/50">No formula set.</li>}
      </ul>
    </div>
  );
}

function FormulaEditor({
  item, materials, onChange,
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
    else { setQty(""); onChange(); }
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
    <div className="mt-3 border-t border-brand-line pt-3">
      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-brand-ink/40">Consumption per box</p>
      <ul className="mb-3 divide-y divide-brand-line">
        {item.item_raw_materials.map((l) => (
          <li key={l.raw_material_id} className="flex items-center justify-between py-2 text-sm">
            <span className="text-brand-ink/70">{l.raw_materials?.name}</span>
            <span className="flex items-center gap-3">
              <span className="font-bold">{l.quantity_consumed_per_unit} {l.raw_materials?.unit}</span>
              <button onClick={() => removeLine(l.raw_material_id)} className="text-brand-orange-dark" aria-label="Remove">✕</button>
            </span>
          </li>
        ))}
        {item.item_raw_materials.length === 0 && <li className="py-2 text-sm text-brand-ink/50">No materials yet.</li>}
      </ul>
      <form onSubmit={addLine} className="flex items-end gap-2">
        <div className="flex-1">
          <label className="label">Material</label>
          <select className="field" value={rawId} onChange={(e) => setRawId(e.target.value)}>
            {materials.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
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
