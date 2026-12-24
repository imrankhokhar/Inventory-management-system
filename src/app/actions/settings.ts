"use server";

import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";
import { revalidatePath } from "next/cache";
import { db, unwrap } from "@/lib/supabase";
import { requirePermission, requireAuth } from "@/lib/permissions";
import { getAppSettings } from "@/lib/settings";
import { T, nowIso } from "@/lib/tables";
import { updateAuthUserByEmail, verifyPassword } from "@/lib/auth-users";

/** Updates the first "AppSettings" row, creating it if the table is empty. */
async function saveAppSettings(data: { appName?: string; logoUrl?: string | null }) {
  const fields: Record<string, unknown> = { UpdatedAt: nowIso() };
  if (data.appName !== undefined) fields.AppName = data.appName;
  if (data.logoUrl !== undefined) fields.LogoUrl = data.logoUrl;

  const rows = unwrap<{ id: unknown }[]>(
    await db().from(T.appSettings).select("id").order("id", { ascending: true }).limit(1)
  );

  if (rows[0]) {
    unwrap(await db().from(T.appSettings).update(fields).eq("id", rows[0].id));
  } else {
    const current = await getAppSettings();
    unwrap(
      await db().from(T.appSettings).insert({
        AppName: current.appName,
        LogoUrl: current.logoUrl,
        ...fields,
      })
    );
  }
}

export type SettingsFormState = {
  error?: string;
  success?: boolean;
  message?: string;
};

const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];
const MAX_SIZE = 5 * 1024 * 1024;

export async function updateBranding(
  _prev: SettingsFormState,
  formData: FormData
): Promise<SettingsFormState> {
  await requirePermission("settings.manage");

  const appName = formData.get("appName")?.toString().trim() ?? "";
  if (!appName) {
    return { error: "App name is required." };
  }

  await saveAppSettings({ appName });

  revalidatePath("/", "layout");
  revalidatePath("/settings");
  revalidatePath("/settings/branding");
  revalidatePath("/login");
  return { success: true, message: "Branding updated." };
}

export async function uploadLogo(
  _prev: SettingsFormState,
  formData: FormData
): Promise<SettingsFormState> {
  try {
    await requirePermission("settings.manage");

    const file = formData.get("logo");
    if (!(file instanceof File) || file.size === 0) {
      return { error: "Please choose a logo image." };
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return { error: "Use PNG, JPG, WEBP, or SVG." };
    }

    if (file.size > MAX_SIZE) {
      return { error: "Logo must be under 5MB." };
    }

    const ext =
      file.type === "image/png"
        ? "png"
        : file.type === "image/webp"
          ? "webp"
          : file.type === "image/svg+xml"
            ? "svg"
            : "jpg";

    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadsDir, { recursive: true });

    const current = await getAppSettings();
    if (current.logoUrl?.startsWith("/uploads/")) {
      const oldPath = path.join(process.cwd(), "public", current.logoUrl);
      await unlink(oldPath).catch(() => undefined);
    }

    const filename = `logo-${Date.now()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(uploadsDir, filename), buffer);

    const logoUrl = `/uploads/${filename}`;

    await saveAppSettings({ logoUrl });

    revalidatePath("/", "layout");
    revalidatePath("/settings");
    revalidatePath("/settings/branding");
    revalidatePath("/login");
    return { success: true, message: "Logo uploaded successfully." };
  } catch (error) {
    console.error("Logo upload failed:", error);
    return {
      error:
        error instanceof Error && /Body exceeded/i.test(error.message)
          ? "Logo file is too large. Please use an image under 5MB."
          : "Failed to upload logo. Please try a smaller image.",
    };
  }
}

export async function removeLogo(): Promise<SettingsFormState> {
  await requirePermission("settings.manage");

  const current = await getAppSettings();
  if (current.logoUrl?.startsWith("/uploads/")) {
    const oldPath = path.join(process.cwd(), "public", current.logoUrl);
    await unlink(oldPath).catch(() => undefined);
  }

  await saveAppSettings({ logoUrl: null });

  revalidatePath("/", "layout");
  revalidatePath("/settings");
  revalidatePath("/settings/branding");
  revalidatePath("/login");
  return { success: true, message: "Logo removed." };
}

export async function changePassword(
  _prev: SettingsFormState,
  formData: FormData
): Promise<SettingsFormState> {
  const session = await requireAuth();

  const currentPassword = formData.get("currentPassword")?.toString() ?? "";
  const newPassword = formData.get("newPassword")?.toString() ?? "";
  const confirmPassword = formData.get("confirmPassword")?.toString() ?? "";

  if (!currentPassword || !newPassword || !confirmPassword) {
    return { error: "All password fields are required." };
  }

  if (newPassword.length < 6) {
    return { error: "New password must be at least 6 characters." };
  }

  if (newPassword !== confirmPassword) {
    return { error: "New passwords do not match." };
  }

  const email = session.user.email;
  if (!email) {
    return { error: "Your account has no email address." };
  }

  // Passwords live in Supabase Auth.
  const valid = await verifyPassword(email, currentPassword);
  if (!valid) {
    return { error: "Current password is incorrect." };
  }

  try {
    await updateAuthUserByEmail(email, { password: newPassword });
  } catch (error) {
    console.error(error);
    return { error: error instanceof Error ? error.message : "Failed to change password." };
  }

  return { success: true, message: "Password changed successfully." };
}

export async function updateProfile(
  _prev: SettingsFormState,
  formData: FormData
): Promise<SettingsFormState> {
  const session = await requireAuth();
  const name = formData.get("name")?.toString().trim() ?? "";

  if (!name) {
    return { error: "Name is required." };
  }

  unwrap(
    await db()
      .from(T.users)
      .update({ Name: name, Updated_at: nowIso() })
      .eq("id", session.user.id)
  );

  revalidatePath("/", "layout");
  revalidatePath("/profile");
  return { success: true, message: "Profile updated." };
}
