import { requireProfile } from "@/lib/auth";
import { DashboardClient } from "./DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const profile = await requireProfile();
  return <DashboardClient name={profile.name} role={profile.role} />;
}
