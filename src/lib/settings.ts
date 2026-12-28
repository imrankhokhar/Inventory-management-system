import { cache } from "react";
import { db } from "@/lib/supabase";
import { getScheme } from "@/lib/color-schemes";
import type { AppSettingsRow } from "@/lib/db-types";

const DEFAULT_SETTINGS: AppSettingsRow = {
  id: 1,
  appName: "StockDesk",
  logoUrl: null,
  colorScheme: getScheme(null).id,
  updatedAt: new Date(0).toISOString(),
};

/**
 * Reads branding from the existing "AppSettings" table
 * (columns: id, AppName, LogoUrl, ColorScheme, UpdatedAt).
 * Falls back to defaults if the table is empty or can't be read, so the
 * login page always renders. Cached per page render.
 */
export const getAppSettings = cache(async (): Promise<AppSettingsRow> => {
  const { data, error } = await db()
    .from("AppSettings")
    .select("*") // Still works before the ColorScheme column has been added.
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
    colorScheme: getScheme(row.ColorScheme).id,
    updatedAt: row.UpdatedAt ?? DEFAULT_SETTINGS.updatedAt,
  };
});
