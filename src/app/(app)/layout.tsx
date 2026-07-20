import { requireProfile } from "@/lib/auth";
import { AppNav } from "@/components/AppNav";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile();

  return (
    <div className="min-h-dvh lg:pl-64">
      <AppNav role={profile.role} name={profile.name} />
      <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-5 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}
