"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Pending = { id: string; sku: string | null; name: string; barcode: string; created_at: string };

export function MappingsClient({ pending }: { pending: Pending[] }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [err, setErr] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold">Barcode Review</h1>
        <p className="text-sm font-semibold text-brand-ink/50">
          Manager-created mappings awaiting your confirmation.
        </p>
      </div>
      {err && <p className="rounded-xl bg-brand-orange/10 px-3 py-2 text-sm font-semibold text-brand-orange-dark">{err}</p>}

      {pending.length === 0 && (
        <p className="card text-sm text-brand-ink/50">Nothing to review — all mappings are confirmed. 🎉</p>
      )}

      {pending.map((p) => (
        <ReviewCard key={p.id} item={p} supabase={supabase} onDone={() => router.refresh()} setErr={setErr} />
      ))}
    </div>
  );
}

function ReviewCard({
  item,
  supabase,
  onDone,
  setErr,
}: {
  item: Pending;
  supabase: ReturnType<typeof createClient>;
  onDone: () => void;
  setErr: (s: string | null) => void;
}) {
  const [name, setName] = useState(item.name);
  const [sku, setSku] = useState(item.sku ?? "");
  const [busy, setBusy] = useState(false);

  async function approve() {
    setBusy(true);
    setErr(null);
    const { error } = await supabase.rpc("review_mapping", {
      p_item_id: item.id,
      p_name: name.trim(),
      p_sku: sku.trim() || null,
      p_approve: true,
    });
    setBusy(false);
    if (error) setErr(error.message);
    else onDone();
  }

  return (
    <div className="card space-y-3">
      <div>
        <p className="font-mono text-sm text-brand-ink/60">{item.barcode}</p>
        <p className="text-xs text-brand-ink/40">
          First scanned {new Date(item.created_at).toLocaleString()}
        </p>
      </div>
      <div>
        <label className="label">Product name</label>
        <input className="field" placeholder="e.g. Chicken & Apple" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div>
        <label className="label">SKU (optional)</label>
        <input className="field" placeholder="e.g. PR-CHK-APL" value={sku} onChange={(e) => setSku(e.target.value)} />
      </div>
      <button className="btn-primary w-full" onClick={approve} disabled={busy || !name.trim()}>
        {busy ? "Saving…" : "Confirm & approve"}
      </button>
    </div>
  );
}
