"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Logo } from "@/components/Logo";
import type { Role } from "@/lib/types";
import {
  IconDashboard, IconScan, IconMaterials, IconItems,
  IconReview, IconUsers, IconAudit, IconMenu, IconSignOut,
} from "@/components/icons";

type NavItem = { href: string; label: string; Icon: (p: { className?: string }) => JSX.Element };

const NAV: Record<Role, NavItem[]> = {
  owner: [
    { href: "/dashboard", label: "Dashboard", Icon: IconDashboard },
    { href: "/scan", label: "Log Production", Icon: IconScan },
    { href: "/products", label: "Products", Icon: IconItems },
    { href: "/materials", label: "Raw Material", Icon: IconMaterials },
    { href: "/mappings", label: "Barcode Review", Icon: IconReview },
    { href: "/users", label: "Users & Factories", Icon: IconUsers },
  ],
  manager: [
    { href: "/dashboard", label: "Dashboard", Icon: IconDashboard },
    { href: "/scan", label: "Log Production", Icon: IconScan },
    { href: "/products", label: "Products", Icon: IconItems },
    { href: "/materials", label: "Raw Material", Icon: IconMaterials },
  ],
  auditor: [
    { href: "/dashboard", label: "Dashboard", Icon: IconDashboard },
    { href: "/audit", label: "Spot-check", Icon: IconAudit },
    { href: "/products", label: "Products", Icon: IconItems },
    { href: "/materials", label: "Raw Material", Icon: IconMaterials },
  ],
};

const ROLE_LABEL: Record<Role, string> = { owner: "Owner", manager: "Factory Manager", auditor: "Auditor" };

export function AppNav({ role, name }: { role: Role; name: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawer, setDrawer] = useState(false);
  const items = NAV[role];

  async function signOut() {
    await createClient().auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  const NavLinks = ({ onNavigate }: { onNavigate?: () => void }) => (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
      {items.map(({ href, label, Icon }) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
              active
                ? "bg-brand-orange/10 text-brand-orange"
                : "text-brand-ink/60 hover:bg-brand-cream hover:text-brand-ink"
            }`}
          >
            <Icon className="h-5 w-5" />
            {label}
          </Link>
        );
      })}
    </nav>
  );

  const UserFooter = () => (
    <div className="border-t border-brand-line p-3">
      <div className="mb-1 flex items-center gap-3 rounded-xl bg-brand-cream px-3 py-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-teal/15 text-sm font-extrabold text-brand-teal-dark">
          {name.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-brand-ink">{name}</p>
          <p className="truncate text-xs font-semibold text-brand-ink/45">{ROLE_LABEL[role]}</p>
        </div>
      </div>
      <button
        onClick={signOut}
        className="flex w-full items-center gap-2.5 rounded-xl border border-brand-line px-3 py-2.5 text-sm font-bold text-brand-orange-dark transition hover:border-brand-orange/40 hover:bg-brand-orange/5"
      >
        <IconSignOut className="h-4 w-4" />
        Sign out
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-brand-line bg-white lg:flex">
        <div className="px-5 py-5">
          <Link href="/dashboard">
            <Logo className="h-10" />
          </Link>
        </div>
        <NavLinks />
        <UserFooter />
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-brand-line bg-brand-cream/85 px-4 py-3 backdrop-blur lg:hidden">
        <Link href="/dashboard">
          <Logo className="h-8" />
        </Link>
        <button
          aria-label="Open menu"
          onClick={() => setDrawer(true)}
          className="flex h-11 w-11 items-center justify-center rounded-full text-brand-ink/70 hover:bg-white"
        >
          <IconMenu />
        </button>
      </header>

      {/* Mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-brand-ink/40 backdrop-blur-sm" onClick={() => setDrawer(false)} />
          <div className="animate-drawer absolute inset-y-0 left-0 flex w-72 max-w-[82vw] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between px-5 py-5">
              <Logo className="h-10" />
              <button
                aria-label="Close menu"
                onClick={() => setDrawer(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-brand-ink/50 hover:bg-brand-cream"
              >
                ✕
              </button>
            </div>
            <NavLinks onNavigate={() => setDrawer(false)} />
            <UserFooter />
          </div>
        </div>
      )}
    </>
  );
}
