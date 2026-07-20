"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createUserAccount, createFactory, setUserActive, deleteUserAccount } from "./actions";
import { Modal } from "@/components/Modal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { StatCard } from "@/components/StatCard";
import { IconUsers, IconPlus, IconMaterials, IconTrash } from "@/components/icons";
import type { Factory, Profile, Role } from "@/lib/types";

type Tab = "users" | "factories";

export function UsersClient({
  users,
  factories,
  currentUserId,
}: {
  users: Profile[];
  factories: Factory[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("users");
  const [addUser, setAddUser] = useState(false);
  const [addFactory, setAddFactory] = useState(false);
  const [pending, startTransition] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Profile | null>(null);

  const factoryName = (id: string | null) => factories.find((f) => f.id === id)?.name ?? "—";

  function toggleActive(u: Profile) {
    setErr(null);
    startTransition(async () => {
      const res = await setUserActive(u.id, !(u.active ?? true));
      if (res.error) setErr(res.error);
      else router.refresh();
    });
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    setErr(null);
    startTransition(async () => {
      const res = await deleteUserAccount(deleteTarget.id);
      if (res.error) setErr(res.error);
      else {
        setDeleteTarget(null);
        router.refresh();
      }
    });
  }

  const seg = (active: boolean) =>
    `flex-1 rounded-full px-4 py-2 text-sm font-bold transition ${
      active ? "bg-brand-orange text-white shadow-sm" : "text-brand-ink/50 hover:text-brand-ink"
    }`;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold sm:text-3xl">Team</h1>
        <button
          className="btn-primary shrink-0"
          onClick={() => (tab === "users" ? setAddUser(true) : setAddFactory(true))}
        >
          <IconPlus className="h-5 w-5" /> {tab === "users" ? "Add user" : "Add factory"}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatCard index={0} label="People" value={users.length} tint="orange" icon={<IconUsers className="h-5 w-5" />} />
        <StatCard index={1} label="Factories" value={factories.length} tint="teal" icon={<IconMaterials className="h-5 w-5" />} />
      </div>

      {/* Toggle */}
      <div className="flex gap-1 rounded-full border border-brand-line bg-white p-1 shadow-sm">
        <button className={seg(tab === "users")} onClick={() => setTab("users")}>Users</button>
        <button className={seg(tab === "factories")} onClick={() => setTab("factories")}>Factories</button>
      </div>

      {err && <p className="rounded-xl bg-brand-orange/10 px-3 py-2 text-sm font-semibold text-brand-orange-dark">{err}</p>}

      {tab === "users" ? (
        <div className="card animate-page p-0">
          <ul className="divide-y divide-brand-line">
            {users.map((u) => {
              const isActive = u.active ?? true;
              const isSelf = u.id === currentUserId;
              return (
                <li key={u.id} className="flex items-center justify-between gap-3 px-5 py-4">
                  {/* Identity */}
                  <div className="flex min-w-0 items-center gap-3">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${isActive ? "bg-brand-teal/15 text-brand-teal-dark" : "bg-brand-ink/10 text-brand-ink/40"}`}>
                      {u.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-bold">{u.name}</p>
                        {isSelf && <span className="text-xs font-medium text-brand-ink/40">(you)</span>}
                        {!isActive && <span className="badge-muted">Inactive</span>}
                      </div>
                      <p className="truncate text-xs text-brand-ink/50">
                        {u.email}
                        {u.role === "manager" && (
                          <span className="text-brand-ink/40"> · {factoryName(u.factory_id)}</span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Role + actions on one line */}
                  <div className="flex shrink-0 items-center gap-2">
                    <span className={`${isActive ? "badge-ok" : "badge-muted"} hidden capitalize sm:inline-flex`}>
                      {u.role}
                    </span>
                    {!isSelf && (
                      <>
                        <button
                          className="h-9 rounded-full border border-brand-line bg-white px-3.5 text-xs font-bold text-brand-ink/60 hover:bg-brand-cream disabled:opacity-50"
                          onClick={() => toggleActive(u)}
                          disabled={pending}
                        >
                          {isActive ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-brand-orange/30 text-brand-orange-dark hover:bg-brand-orange/5"
                          onClick={() => setDeleteTarget(u)}
                          aria-label="Delete user"
                        >
                          <IconTrash className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
            {users.length === 0 && <li className="px-5 py-4 text-sm text-brand-ink/50">No users yet.</li>}
          </ul>
        </div>
      ) : (
        <div className="card animate-page p-0">
          <ul className="divide-y divide-brand-line">
            {factories.map((f) => (
              <li key={f.id} className="flex items-center justify-between px-5 py-4">
                <span className="font-bold">{f.name}</span>
                <span className="text-sm text-brand-ink/50">{f.location ?? "—"}</span>
              </li>
            ))}
            {factories.length === 0 && <li className="px-5 py-4 text-sm text-brand-ink/50">No factories yet.</li>}
          </ul>
        </div>
      )}

      <AddUserModal open={addUser} onClose={() => setAddUser(false)} factories={factories} />
      <AddFactoryModal open={addFactory} onClose={() => setAddFactory(false)} />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete user?"
        danger
        busy={pending}
        confirmLabel="Delete permanently"
        message={
          <>
            <b>{deleteTarget?.name}</b>&apos;s login and account will be permanently removed. Their production
            history is kept. To temporarily block access instead, use <b>Deactivate</b>.
          </>
        }
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function AddUserModal({ open, onClose, factories }: { open: boolean; onClose: () => void; factories: Factory[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("manager");
  const [factoryId, setFactoryId] = useState(factories[0]?.id ?? "");
  const [err, setErr] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    startTransition(async () => {
      const res = await createUserAccount({ name, email, password, role, factoryId });
      if (res.error) setErr(res.error);
      else {
        setName(""); setEmail(""); setPassword("");
        router.refresh();
        onClose();
      }
    });
  }

  return (
    <Modal open={open} onClose={onClose} title="Add user">
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="label">Name</label>
          <input className="field" placeholder="e.g. Sarah Khan" value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
        </div>
        <div>
          <label className="label">Email</label>
          <input className="field" placeholder="name@primeraw.co" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <label className="label">Temporary password</label>
          <input className="field" placeholder="At least 6 characters" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
        </div>
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="label">Role</label>
            <select className="field" value={role} onChange={(e) => setRole(e.target.value as Role)}>
              <option value="manager">Manager</option>
              <option value="auditor">Auditor</option>
              <option value="owner">Owner</option>
            </select>
          </div>
          {role === "manager" && (
            <div className="flex-1">
              <label className="label">Factory</label>
              <select className="field" value={factoryId} onChange={(e) => setFactoryId(e.target.value)}>
                {factories.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
          )}
        </div>
        {err && <p className="text-sm font-semibold text-brand-orange-dark">{err}</p>}
        <div className="flex gap-2 pt-1">
          <button type="button" className="btn-ghost flex-1" onClick={onClose}>Cancel</button>
          <button className="btn-primary flex-1" disabled={pending}>{pending ? "Working…" : "Create user"}</button>
        </div>
      </form>
    </Modal>
  );
}

function AddFactoryModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [err, setErr] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    startTransition(async () => {
      const res = await createFactory({ name, location });
      if (res.error) setErr(res.error);
      else {
        setName(""); setLocation("");
        router.refresh();
        onClose();
      }
    });
  }

  return (
    <Modal open={open} onClose={onClose} title="Add factory">
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="label">Name</label>
          <input className="field" placeholder="e.g. Manchester Plant" value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
        </div>
        <div>
          <label className="label">Location</label>
          <input className="field" placeholder="e.g. Manchester, UK" value={location} onChange={(e) => setLocation(e.target.value)} />
        </div>
        {err && <p className="text-sm font-semibold text-brand-orange-dark">{err}</p>}
        <div className="flex gap-2 pt-1">
          <button type="button" className="btn-ghost flex-1" onClick={onClose}>Cancel</button>
          <button className="btn-primary flex-1" disabled={pending}>{pending ? "Working…" : "Add factory"}</button>
        </div>
      </form>
    </Modal>
  );
}
