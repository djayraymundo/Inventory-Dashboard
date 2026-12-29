"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export interface ChangePasswordState {
  error?: string;
  success?: string;
}

export type UpdateProfileState = ChangePasswordState;

const MIN_PASSWORD_LENGTH = 8;

export async function updateProfile(
  _prev: UpdateProfileState,
  formData: FormData
): Promise<UpdateProfileState> {
  const fullName = String(formData.get("fullName") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();

  if (!fullName) return { error: "Full name is required." };
  if (fullName.length > 100) return { error: "Full name is too long." };
  if (phone && !/^[0-9+()\-\s]{7,20}$/.test(phone)) {
    return { error: "Enter a valid contact number." };
  }
  if (address.length > 300) return { error: "Address is too long." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session has ended. Please sign in again." };

  // Users have no RLS update policy on profiles (so they can't change their own role),
  // so write through the service role, limited to these columns and their own row.
  const { error } = await createAdminClient()
    .from("profiles")
    .update({ full_name: fullName, phone, address })
    .eq("id", user.id);
  if (error) {
    console.error("Failed to update profile", error);
    return { error: "Couldn't save your profile. Please try again." };
  }

  // Name shows in the TopBar, which comes from the dashboard layout.
  revalidatePath("/", "layout");
  return { success: "Profile saved." };
}

export async function changePassword(
  _prev: ChangePasswordState,
  formData: FormData
): Promise<ChangePasswordState> {
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!currentPassword || !newPassword || !confirmPassword) {
    return { error: "Please fill in all fields." };
  }
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    return { error: `New password must be at least ${MIN_PASSWORD_LENGTH} characters.` };
  }
  if (newPassword !== confirmPassword) return { error: "New passwords don't match." };
  if (newPassword === currentPassword) {
    return { error: "New password must be different from your current password." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return { error: "Your session has ended. Please sign in again." };

  // Confirm the current password before allowing the change.
  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  });
  if (verifyError) return { error: "Current password is incorrect." };

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    if (error.code === "weak_password") return { error: "New password is too weak." };
    console.error("Failed to change password", error);
    return { error: "Couldn't change your password. Please try again." };
  }

  return { success: "Password changed." };
}
