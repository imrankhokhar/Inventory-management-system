"use server";

import { createUserWithLogin } from "@/lib/user-accounts";
import { emailError, newPasswordError } from "@/lib/validation";

export type SignupFormState = {
  error?: string;
  success?: boolean;
};

/**
 * Self sign-up: creates a Supabase Auth login and a "User" row.
 * The role is left to the database default (RoleID default / trigger).
 */
export async function signupUser(
  _prev: SignupFormState,
  formData: FormData
): Promise<SignupFormState> {
  const name = formData.get("name")?.toString().trim() ?? "";
  const email = formData.get("email")?.toString().trim().toLowerCase() ?? "";
  const password = formData.get("password")?.toString() ?? "";
  const confirmPassword = formData.get("confirmPassword")?.toString() ?? "";

  if (!name || !email || !password) {
    return { error: "All fields are required." };
  }

  const invalid = emailError(email) ?? newPasswordError(password);
  if (invalid) return { error: invalid };

  if (password !== confirmPassword) {
    return { error: "Passwords do not match." };
  }

  try {
    await createUserWithLogin({ name, email, password, roleId: null });
    return { success: true };
  } catch (error) {
    console.error(error);
    return {
      error: error instanceof Error ? error.message : "Failed to create account. Please try again.",
    };
  }
}
