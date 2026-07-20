"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Logo } from "@/components/Logo";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-8">
      {/* soft brand glow accents */}
      <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-brand-orange/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-brand-teal/10 blur-3xl" />

      <div className="animate-rise relative w-full max-w-[400px]">
        <div className="overflow-hidden rounded-2xl border border-brand-line bg-white shadow-[0_10px_40px_-12px_rgba(28,36,33,0.18)]">
          {/* header */}
          <div className="flex flex-col items-center gap-3 px-8 pb-2 pt-9">
            <Logo className="h-16" />
            <p className="text-sm font-semibold text-brand-ink/45">Production &amp; Inventory</p>
          </div>

          <form onSubmit={onSubmit} className="space-y-4 px-6 pb-8 pt-6 sm:px-8">
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder="you@primeraw.co"
                className="field"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                className="field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {error && (
              <p className="rounded-xl bg-brand-orange/10 px-3 py-2.5 text-sm font-semibold text-brand-orange-dark">
                {error}
              </p>
            )}

            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs font-medium text-brand-ink/40">
          Prime Raw · Factory Production &amp; Inventory
        </p>
      </div>
    </main>
  );
}
