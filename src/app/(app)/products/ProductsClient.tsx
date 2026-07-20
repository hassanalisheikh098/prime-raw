"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { StatCard } from "@/components/StatCard";
import { Modal } from "@/components/Modal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { IconItems, IconReview, IconScan, IconPlus, IconEdit, IconChevron, IconArchive, IconTrash } from "@/components/icons";
import { RAW_UNIT, type Role } from "@/lib/types";

type ItemRow = {
  id: string;
  sku: string | null;
  name: string;
  barcode: string;
  approved: boolean;
  active: boolean;
  raw_per_unit: number;
  produced: number;
};

export function ProductsClient({ items, role }: { items: ItemRow[]; role: Role }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const isOwner = role === "owner";
  const [openId, setOpenId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<ItemRow | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ItemRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const pending = items.filter((i) => !i.approved && i.active).length;
  const archivedCount = items.filter((i) => !i.active).length;
  const filtered = items
    .filter((i) => (showArchived ? !i.active : i.active))
    .filter((i) => [i.name, i.barcode, i.sku ?? ""].some((v) => v.toLowerCase().includes(query.toLowerCase())));

  useEffect(() => {
    if (showArchived && archivedCount === 0) setShowArchived(false);
  }, [showArchived, archivedCount]);

  async function setActive(id: string, active: boolean) {
    setErr(null);
    const { error } = await supabase.from("items").update({ active }).eq("id", id);
    if (error) setErr(error.message);
    else router.refresh();
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusy(true);
    setErr(null);
    const { error } = await supabase.from("items").delete().eq("id", deleteTarget.id);
    setBusy(false);
    if (error) setErr(error.message);
    else {
      setDeleteTarget(null);
      router.refresh();
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">Products</h1>
          <p className="text-sm font-semibold text-brand-ink/50">Finished goods &amp; their raw-material usage</p>
        </div>
        {isOwner && (
          <button className="btn-primary shrink-0" onClick={() => setAddOpen(true)}>
            <IconPlus className="h-5 w-5" /> Add Product
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard index={0} label="Total Products" value={items.filter((i) => i.active).length} tint="orange" icon={<IconItems className="h-5 w-5" />} />
        <StatCard index={1} label="Total Produced" value={items.reduce((s, i) => s + i.produced, 0)} tint="teal" icon={<IconScan className="h-5 w-5" />} />
        {isOwner && (
          <StatCard index={2} label="Awaiting Review" value={pending} tint="rose" icon={<IconReview className="h-5 w-5" />} />
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          className="field flex-1"
          placeholder="Search products…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {isOwner && archivedCount > 0 && (
          <button
            className={`btn shrink-0 border ${showArchived ? "border-brand-orange/40 bg-brand-orange/10 text-brand-orange-dark" : "border-brand-line bg-white text-brand-ink/60"}`}
            onClick={() => setShowArchived((v) => !v)}
          >
            <IconArchive className="h-4 w-4" /> Archived ({archivedCount})
          </button>
        )}
      </div>

      {err && <p className="rounded-xl bg-brand-orange/10 px-3 py-2 text-sm font-semibold text-brand-orange-dark">{err}</p>}

      <div className="card overflow-hidden p-0">
        <div className="hidden grid-cols-[2fr_1.5fr_1.1fr_0.8fr_1fr_1.25rem] items-center gap-3 border-b border-brand-line px-5 py-3 text-[11px] font-bold uppercase tracking-wide text-brand-ink/40 sm:grid">
          <span>Product</span>
          <span>Barcode</span>
          <span>Raw / box</span>
          <span className="text-center">Made</span>
          <span>Status</span>
          <span />
        </div>

        {filtered.map((it) => (
          <ProductRow
            key={it.id}
            it={it}
            open={openId === it.id}
            onToggle={() => setOpenId(openId === it.id ? null : it.id)}
            isOwner={isOwner}
            onEdit={() => setEditing(it)}
            onArchiveToggle={() => setActive(it.id, !it.active)}
            onDelete={() => setDeleteTarget(it)}
          />
        ))}
        {filtered.length === 0 && (
          <p className="px-5 py-8 text-center text-sm text-brand-ink/50">No products found.</p>
        )}
      </div>

      {isOwner && (
        <ProductModal
          key={editing?.id ?? "new"}
          open={addOpen || !!editing}
          item={editing}
          onClose={() => {
            setAddOpen(false);
            setEditing(null);
          }}
          onDone={() => router.refresh()}
        />
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete product?"
        danger
        busy={busy}
        confirmLabel="Delete permanently"
        message={<><b>{deleteTarget?.name}</b> will be permanently deleted. This can&apos;t be undone.</>}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function ProductRow({
  it, open, onToggle, isOwner, onEdit, onArchiveToggle, onDelete,
}: {
  it: ItemRow;
  open: boolean;
  onToggle: () => void;
  isOwner: boolean;
  onEdit: () => void;
  onArchiveToggle: () => void;
  onDelete: () => void;
}) {
  const chevron = (
    <IconChevron className={`h-4 w-4 shrink-0 text-brand-ink/30 transition-transform ${open ? "rotate-90" : ""}`} />
  );
  const status = !it.active ? (
    <span className="badge-muted">Archived</span>
  ) : it.approved ? (
    <span className="badge-low">Active</span>
  ) : (
    <span className="badge bg-amber-100 text-amber-700">Pending</span>
  );
  const rawPerBox = `${it.raw_per_unit} ${RAW_UNIT}`;

  return (
    <div className="border-b border-brand-line last:border-0">
      <button
        onClick={onToggle}
        className={`block w-full text-left transition-colors hover:bg-brand-cream ${open ? "bg-brand-cream" : ""}`}
      >
        {/* Desktop */}
        <div className="hidden grid-cols-[2fr_1.5fr_1.1fr_0.8fr_1fr_1.25rem] items-center gap-3 px-5 py-4 sm:grid">
          <div className="min-w-0">
            <p className="truncate font-bold text-brand-ink">{it.name}</p>
            {it.sku && <p className="truncate text-xs text-brand-ink/45">{it.sku}</p>}
          </div>
          <p className="truncate font-mono text-sm font-semibold text-brand-orange">{it.barcode}</p>
          <p className="text-sm font-semibold text-brand-ink/70">{rawPerBox}</p>
          <p className="text-center text-base font-bold tabular-nums text-brand-ink">{it.produced}</p>
          <div>{status}</div>
          {chevron}
        </div>

        {/* Mobile */}
        <div className="flex items-center gap-3 px-4 py-3.5 sm:hidden">
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold text-brand-ink">{it.name}</p>
            <p className="truncate font-mono text-xs font-semibold text-brand-orange">{it.barcode}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {status}
            <span className="text-sm font-bold tabular-nums text-brand-ink">{it.produced}</span>
            {chevron}
          </div>
        </div>
      </button>

      {open && (
        <div className="bg-brand-cream/50 px-5 py-4">
          <div className="flex items-center justify-between rounded-xl border border-brand-line bg-white px-4 py-3">
            <span className="text-sm font-semibold text-brand-ink/60">Raw material used per box</span>
            <span className="text-base font-extrabold text-brand-ink">{rawPerBox}</span>
          </div>
          {isOwner && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button className="btn-ghost" onClick={onEdit}>
                <IconEdit className="h-4 w-4" /> Edit product
              </button>
              <button className="btn-ghost" onClick={onArchiveToggle}>
                <IconArchive className="h-4 w-4" /> {it.active ? "Archive" : "Restore"}
              </button>
              {it.produced === 0 ? (
                <button
                  className="btn border border-brand-orange/30 bg-white text-brand-orange-dark hover:bg-brand-orange/5"
                  onClick={onDelete}
                >
                  <IconTrash className="h-4 w-4" /> Delete
                </button>
              ) : (
                <span className="inline-flex items-center px-2 text-xs font-medium text-brand-ink/40">
                  Has production history — archive instead of deleting
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Add + Edit share one modal. `item` null = add mode.
function ProductModal({
  open, item, onClose, onDone,
}: {
  open: boolean;
  item: ItemRow | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const supabase = useMemo(() => createClient(), []);
  const isEdit = !!item;
  const [name, setName] = useState(item?.name ?? "");
  const [sku, setSku] = useState(item?.sku ?? "");
  const [barcode, setBarcode] = useState(item?.barcode ?? "");
  const [raw, setRaw] = useState(item ? String(item.raw_per_unit) : "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !barcode.trim()) return;
    const rawNum = parseFloat(raw);
    if (!(rawNum >= 0)) {
      setErr("Enter the raw material used per box (0 or more).");
      return;
    }
    setBusy(true);
    setErr(null);
    const payload = {
      name: name.trim(),
      sku: sku.trim() || null,
      barcode: barcode.trim(),
      raw_per_unit: rawNum,
      approved: true,
    };
    const { error } = isEdit
      ? await supabase.from("items").update(payload).eq("id", item!.id)
      : await supabase.from("items").insert(payload);
    setBusy(false);
    if (error) {
      setErr(error.message);
      return;
    }
    onDone();
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? "Edit product" : "Add product"}>
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="label">Product name</label>
          <input className="field" placeholder="e.g. Chicken & Apple" value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
        </div>
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="label">SKU (optional)</label>
            <input className="field" placeholder="e.g. PR-CHK-APL" value={sku} onChange={(e) => setSku(e.target.value)} />
          </div>
          <div className="flex-1">
            <label className="label">Barcode</label>
            <input className="field" placeholder="e.g. 5061116880028" inputMode="numeric" value={barcode} onChange={(e) => setBarcode(e.target.value)} required />
          </div>
        </div>
        <div>
          <label className="label">Raw material used per box ({RAW_UNIT})</label>
          <input className="field" placeholder="e.g. 0.4" type="number" step="any" min="0" value={raw} onChange={(e) => setRaw(e.target.value)} required />
        </div>
        {err && <p className="text-sm font-semibold text-brand-orange-dark">{err}</p>}
        <div className="flex gap-2 pt-1">
          <button type="button" className="btn-ghost flex-1" onClick={onClose}>Cancel</button>
          <button className="btn-primary flex-1" disabled={busy}>{busy ? "Saving…" : isEdit ? "Save product" : "Add product"}</button>
        </div>
      </form>
    </Modal>
  );
}
