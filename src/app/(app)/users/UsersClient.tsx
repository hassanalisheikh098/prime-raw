"use client";

import { useState, useTransition } from "react";
import { createUserAccount, createFactory } from "./actions";
import type { Factory, Profile, Role } from "@/lib/types";

export function UsersClient({ users, factories }: { users: Profile[]; factories: Factory[] }) {
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // new user
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("manager");
  const [factoryId, setFactoryId] = useState(factories[0]?.id ?? "");

  // new factory
  const [fName, setFName] = useState("");
  const [fLoc, setFLoc] = useState("");

  const factoryName = (id: string | null) => factories.find((f) => f.id === id)?.name ?? "—";

  function submitUser(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    startTransition(async () => {
      const res = await createUserAccount({ name, email, password, role, factoryId });
      if (res.error) setErr(res.error);
      else {
        setMsg("User created.");
        setName("");
        setEmail("");
        setPassword("");
      }
    });
  }

  function submitFactory(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    startTransition(async () => {
      const res = await createFactory({ name: fName, location: fLoc });
      if (res.error) setErr(res.error);
      else {
        setMsg("Factory added.");
        setFName("");
        setFLoc("");
      }
    });
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Users &amp; Factories</h1>
      {err && <p className="rounded-xl bg-brand-orange/10 px-3 py-2 text-sm font-semibold text-brand-orange-dark">{err}</p>}
      {msg && <p className="rounded-xl bg-brand-teal/10 px-3 py-2 text-sm font-semibold text-brand-teal-dark">{msg}</p>}

      {/* Add user */}
      <form onSubmit={submitUser} className="card space-y-3">
        <p className="font-extrabold">Add user</p>
        <div>
          <label className="label">Name</label>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div>
          <label className="label">Email</label>
          <input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <label className="label">Temporary password</label>
          <input className="field" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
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
                {factories.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>
        <button className="btn-primary w-full" disabled={pending}>
          {pending ? "Working…" : "Create user"}
        </button>
      </form>

      {/* Users list */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-brand-ink/40">People</h2>
        <div className="card">
          <ul className="divide-y divide-brand-ink/5">
            {users.map((u) => (
              <li key={u.id} className="flex items-center justify-between gap-2 py-2.5">
                <div className="min-w-0">
                  <p className="truncate font-bold">{u.name}</p>
                  <p className="truncate text-xs text-brand-ink/50">{u.email}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end">
                  <span className="pill bg-brand-teal/10 capitalize text-brand-teal-dark">{u.role}</span>
                  {u.role === "manager" && (
                    <span className="mt-0.5 text-xs text-brand-ink/50">{factoryName(u.factory_id)}</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Add factory */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-brand-ink/40">Factories</h2>
        <form onSubmit={submitFactory} className="card space-y-3">
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="label">Name</label>
              <input className="field" value={fName} onChange={(e) => setFName(e.target.value)} required />
            </div>
            <div className="flex-1">
              <label className="label">Location</label>
              <input className="field" value={fLoc} onChange={(e) => setFLoc(e.target.value)} />
            </div>
          </div>
          <button className="btn-teal w-full" disabled={pending}>Add factory</button>
        </form>
        <div className="card">
          <ul className="divide-y divide-brand-ink/5">
            {factories.map((f) => (
              <li key={f.id} className="flex justify-between py-2 text-sm">
                <span className="font-semibold">{f.name}</span>
                <span className="text-brand-ink/50">{f.location}</span>
              </li>
            ))}
            {factories.length === 0 && <li className="py-2 text-sm text-brand-ink/50">No factories yet.</li>}
          </ul>
        </div>
      </section>
    </div>
  );
}
