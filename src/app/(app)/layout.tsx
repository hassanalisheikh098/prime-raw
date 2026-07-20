import { requireProfile } from "@/lib/auth";
import { AppNav } from "@/components/AppNav";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile();

  return (
    <div className="min-h-dvh">
      <AppNav role={profile.role} name={profile.name} />
      <main className="mx-auto w-full max-w-2xl px-4 pb-24 pt-4">{children}</main>
    </div>
  );
}
