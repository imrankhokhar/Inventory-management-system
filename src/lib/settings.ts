import { db } from "@/lib/supabase";
import type { AppSettingsRow } from "@/lib/db-types";

const DEFAULT_SETTINGS: AppSettingsRow = {
  id: 1,
  appName: "StockDesk",
  logoUrl: null,
  updatedAt: new Date(0).toISOString(),
};

/**
 * Reads branding from the existing "AppSettings" table
 * (columns: id, AppName, LogoUrl, UpdatedAt).
 * Falls back to defaults if the table is empty or can't be read, so the
 * login page always renders.
 */
export async function getAppSettings(): Promise<AppSettingsRow> {
  const { data, error } = await db()
    .from("AppSettings")
    .select("id, AppName, LogoUrl, UpdatedAt")
    .order("id", { ascending: true })
    .limit(1);

  if (error) {
    console.error('[settings] Reading "AppSettings" failed:', error.message);
    return DEFAULT_SETTINGS;
  }

  const row = data?.[0];
  if (!row) return DEFAULT_SETTINGS;

  return {
    id: Number(row.id) || 1,
    appName: row.AppName || DEFAULT_SETTINGS.appName,
    logoUrl: row.LogoUrl ?? null,
    updatedAt: row.UpdatedAt ?? DEFAULT_SETTINGS.updatedAt,
  };
}
