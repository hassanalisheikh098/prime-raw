"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function AddMaterialForm() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("kg");
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !unit.trim()) return;
    setErr(null);
    const { error } = await supabase.from("raw_materials").insert({ name: name.trim(), unit: unit.trim() });
    if (error) setErr(error.message);
    else { setName(""); setUnit("kg"); setOpen(false); router.refresh(); }
  }

  if (!open) {
    return (
      <button className="btn-ghost w-full" onClick={() => setOpen(true)}>
        + Add a new raw material
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="card animate-rise space-y-3">
      <p className="font-extrabold">New raw material</p>
      <div className="flex gap-2">
        <div className="flex-1">
          <label className="label">Name</label>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
        </div>
        <div className="w-24">
          <label className="label">Unit</label>
          <input className="field" value={unit} onChange={(e) => setUnit(e.target.value)} required />
        </div>
      </div>
      {err && <p className="text-sm font-semibold text-brand-orange-dark">{err}</p>}
      <div className="flex gap-2">
        <button type="button" className="btn-ghost flex-1" onClick={() => setOpen(false)}>Cancel</button>
        <button className="btn-teal flex-1">Add material</button>
      </div>
    </form>
  );
}
