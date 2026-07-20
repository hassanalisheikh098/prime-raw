"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Logo } from "@/components/Logo";
import type { Role } from "@/lib/types";
import {
  IconDashboard, IconScan, IconMaterials, IconItems,
  IconReview, IconUsers, IconAudit, IconMenu,
} from "@/components/icons";

type NavItem = { href: string; label: string; Icon: (p: { className?: string }) => JSX.Element };

const PRIMARY: Record<Role, NavItem[]> = {
  owner: [
    { href: "/dashboard", label: "Dashboard", Icon: IconDashboard },
    { href: "/scan", label: "Scan", Icon: IconScan },
    { href: "/materials", label: "Materials", Icon: IconMaterials },
  ],
  manager: [
    { href: "/dashboard", label: "Dashboard", Icon: IconDashboard },
    { href: "/scan", label: "Scan", Icon: IconScan },
    { href: "/materials", label: "Materials", Icon: IconMaterials },
  ],
  auditor: [
    { href: "/dashboard", label: "Dashboard", Icon: IconDashboard },
    { href: "/audit", label: "Spot-check", Icon: IconAudit },
    { href: "/materials", label: "Materials", Icon: IconMaterials },
  ],
};

const MORE: Record<Role, NavItem[]> = {
  owner: [
    { href: "/items", label: "Items & formulas", Icon: IconItems },
    { href: "/mappings", label: "Barcode review", Icon: IconReview },
    { href: "/users", label: "Users", Icon: IconUsers },
  ],
  manager: [],
  auditor: [],
};

export function AppNav({ role, name }: { role: Role; name: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const primary = PRIMARY[role];
  const more = MORE[role];

  async function signOut() {
    await createClient().auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <>
      {/* Top bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-brand-ink/5 bg-brand-cream/90 px-4 py-3 backdrop-blur">
        <Link href="/dashboard">
          <Logo className="text-xl" />
        </Link>
        {(more.length > 0 || true) && (
          <button
            aria-label="Menu"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-brand-ink/70 hover:bg-brand-ink/5"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <IconMenu />
          </button>
        )}
      </header>

      {/* Slide-down menu */}
      {menuOpen && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
          <div className="absolute right-3 top-16 z-40 w-60 overflow-hidden rounded-2xl border border-brand-ink/10 bg-white shadow-xl">
            <div className="border-b border-brand-ink/5 px-4 py-3">
              <p className="truncate font-bold">{name}</p>
              <p className="text-xs font-semibold capitalize text-brand-ink/50">{role}</p>
            </div>
            {more.map(({ href, label, Icon }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-3 text-sm font-semibold hover:bg-brand-cream"
              >
                <Icon className="h-5 w-5 text-brand-teal" />
                {label}
              </Link>
            ))}
            <button
              onClick={signOut}
              className="flex w-full items-center gap-3 border-t border-brand-ink/5 px-4 py-3 text-left text-sm font-semibold text-brand-orange-dark hover:bg-brand-cream"
            >
              Sign out
            </button>
          </div>
        </>
      )}

      {/* Bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 border-t border-brand-ink/5 bg-white pb-[env(safe-area-inset-bottom)]">
        {primary.map(({ href, label, Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-bold ${
                active ? "text-brand-orange" : "text-brand-ink/40"
              }`}
            >
              <Icon className="h-6 w-6" />
              {label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
