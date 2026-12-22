"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient, getAdminUser } from "@/lib/supabase/admin";

export interface CreateUserState {
  error?: string;
  success?: string;
}

const MIN_PASSWORD_LENGTH = 8;

export async function createUser(
  _prev: CreateUserState,
  formData: FormData
): Promise<CreateUserState> {
  if (!(await getAdminUser())) return { error: "Only admins can create accounts." };

  const fullName = String(formData.get("fullName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const isAdmin = formData.get("role") === "Administrator";

  if (!fullName || !email || !password) return { error: "Please fill in all fields." };
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.` };
  }

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error || !data.user) {
    if (error?.code === "email_exists") return { error: "An account with this email already exists." };
    if (error?.code === "weak_password") return { error: "Password is too weak." };
    console.error("Failed to create user", error);
    return { error: "Couldn't create the account. Please try again." };
  }

  // The signup trigger creates the profile; set the chosen role on it.
  const { error: profileError } = await admin
    .from("profiles")
    .upsert({
      id: data.user.id,
      full_name: fullName,
      role: isAdmin ? "Administrator" : "Staff",
      is_admin: isAdmin,
    });
  if (profileError) {
    console.error("Failed to set profile", profileError);
    await admin.auth.admin.deleteUser(data.user.id);
    return { error: "Couldn't create the account. Please try again." };
  }

  revalidatePath("/users");
  return { success: `Account created for ${fullName}. They can now sign in with ${email}.` };
}

export async function resetUserPassword(
  _prev: CreateUserState,
  formData: FormData
): Promise<CreateUserState> {
  const currentAdmin = await getAdminUser();
  if (!currentAdmin) return { error: "Only admins can reset passwords." };

  const userId = String(formData.get("userId") ?? "");
  const password = String(formData.get("password") ?? "");
  if (userId === currentAdmin.id) {
    return { error: "Use Settings to change your own password." };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.` };
  }

  const { error } = await createAdminClient().auth.admin.updateUserById(userId, { password });
  if (error) {
    if (error.code === "weak_password") return { error: "Password is too weak." };
    console.error("Failed to reset password", error);
    return { error: "Couldn't reset the password. Please try again." };
  }

  return { success: "Password reset. Share it with the user in person." };
}

export async function deleteUser(userId: string): Promise<{ error?: string }> {
  const currentAdmin = await getAdminUser();
  if (!currentAdmin) return { error: "Only admins can remove accounts." };
  if (currentAdmin.id === userId) return { error: "You can't remove your own account." };

  const { error } = await createAdminClient().auth.admin.deleteUser(userId);
  if (error) {
    console.error("Failed to delete user", error);
    return { error: "Couldn't remove the account. Please try again." };
  }

  revalidatePath("/users");
  return {};
}
