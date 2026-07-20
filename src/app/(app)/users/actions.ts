"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Role } from "@/lib/types";

async function assertOwner() {
  return (await ownerUserId()) !== null;
}

// Returns the signed-in user's id if they are an owner, else null.
async function ownerUserId(): Promise<string | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("users").select("role").eq("id", user.id).single();
  return data?.role === "owner" ? user.id : null;
}

export async function createUserAccount(input: {
  name: string;
  email: string;
  password: string;
  role: Role;
  factoryId: string | null;
}): Promise<{ error?: string }> {
  if (!(await assertOwner())) return { error: "Not authorised." };

  const { name, email, password, role } = input;
  const factoryId = role === "manager" ? input.factoryId : null;

  if (!name.trim() || !email.trim() || password.length < 6) {
    return { error: "Name, email and a 6+ character password are required." };
  }
  if (role === "manager" && !factoryId) {
    return { error: "A manager must be assigned to a factory." };
  }

  const admin = createAdminClient();
  const { data: created, error: authErr } = await admin.auth.admin.createUser({
    email: email.trim(),
    password,
    email_confirm: true,
  });
  if (authErr || !created.user) return { error: authErr?.message ?? "Could not create the login." };

  const { error: profErr } = await admin.from("users").insert({
    id: created.user.id,
    name: name.trim(),
    email: email.trim(),
    role,
    factory_id: factoryId,
  });
  if (profErr) {
    // roll back the orphaned auth user so the email can be reused
    await admin.auth.admin.deleteUser(created.user.id);
    return { error: profErr.message };
  }

  revalidatePath("/users");
  return {};
}

// Deactivate/reactivate a user. Deactivating bans the auth login so they can't sign in.
export async function setUserActive(userId: string, active: boolean): Promise<{ error?: string }> {
  const ownerId = await ownerUserId();
  if (!ownerId) return { error: "Not authorised." };
  if (userId === ownerId) return { error: "You can't deactivate your own account." };

  const admin = createAdminClient();
  const { error: banErr } = await admin.auth.admin.updateUserById(userId, {
    ban_duration: active ? "none" : "876000h", // ~100 years = effectively banned
  });
  if (banErr) return { error: banErr.message };

  const { error } = await admin.from("users").update({ active }).eq("id", userId);
  if (error) return { error: error.message };

  revalidatePath("/users");
  return {};
}

// Permanently delete a user's account (login + profile). History is preserved (FKs null out).
export async function deleteUserAccount(userId: string): Promise<{ error?: string }> {
  const ownerId = await ownerUserId();
  if (!ownerId) return { error: "Not authorised." };
  if (userId === ownerId) return { error: "You can't delete your own account." };

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) return { error: error.message };

  revalidatePath("/users");
  return {};
}

export async function createFactory(input: {
  name: string;
  location: string;
}): Promise<{ error?: string }> {
  if (!(await assertOwner())) return { error: "Not authorised." };
  if (!input.name.trim()) return { error: "Factory name is required." };

  const supabase = createClient();
  const { error } = await supabase
    .from("factories")
    .insert({ name: input.name.trim(), location: input.location.trim() || null });
  if (error) return { error: error.message };

  revalidatePath("/users");
  return {};
}
