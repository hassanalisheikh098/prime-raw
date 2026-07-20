import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { AuditClient } from "./AuditClient";

export default async function AuditPage() {
  const profile = await requireProfile();
  if (profile.role === "manager") redirect("/dashboard"); // managers don't spot-check
  return <AuditClient />;
}
