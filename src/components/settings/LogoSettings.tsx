"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ImagePlus, Trash2, Upload } from "lucide-react";
import {
  removeLogo,
  updateBranding,
  uploadLogo,
  type SettingsFormState,
} from "@/app/actions/settings";

type LogoSettingsProps = {
  appName: string;
  logoUrl: string | null;
  canManage: boolean;
};

const initialState: SettingsFormState = {};

export function LogoSettings({ appName, logoUrl, canManage }: LogoSettingsProps) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [brandState, brandAction, brandPending] = useActionState(
    updateBranding,
    initialState
  );
  const [logoState, logoAction, logoPending] = useActionState(
    uploadLogo,
    initialState
  );

  useEffect(() => {
    if (brandState.success || logoState.success) {
      router.refresh();
      setPreview(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  }, [brandState.success, logoState.success, router]);

  if (!canManage) {
    return (
      <section className="surface-card rounded-3xl p-6">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          Branding
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          You can view branding, but only managers can update the logo.
        </p>
        <div className="mt-5 flex items-center gap-4">
          <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-slate-200">
            {logoUrl ? (
              <Image
                src={logoUrl}
                alt={appName}
                width={80}
                height={80}
                className="h-full w-full object-contain p-2"
                unoptimized
              />
            ) : (
              <ImagePlus className="h-7 w-7 text-slate-400" />
            )}
          </div>
          <div>
            <p className="font-medium text-slate-900">{appName}</p>
            <p className="text-sm text-slate-500">
              {logoUrl ? "Custom logo active" : "Default icon in use"}
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="surface-card rounded-3xl p-6 md:p-7">
      <div className="mb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-teal-700">
          Branding
        </p>
        <h2 className="mt-1 font-display text-xl font-semibold text-slate-900">
          Logo & app identity
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Upload a logo for the login screen and sidebar menu.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-gradient-to-b from-slate-50 to-white p-6">
          <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-3xl bg-white shadow-lg shadow-slate-200/70 ring-1 ring-slate-100">
            {preview || logoUrl ? (
              <Image
                src={preview || logoUrl!}
                alt="Logo preview"
                width={112}
                height={112}
                className="h-full w-full object-contain p-3"
                unoptimized
              />
            ) : (
              <ImagePlus className="h-8 w-8 text-slate-300" />
            )}
          </div>
          <p className="mt-3 text-center text-xs text-slate-500">
            PNG, JPG, WEBP or SVG · max 5MB
          </p>
        </div>

        <div className="space-y-6">
          <form action={brandAction} className="space-y-3">
            <label className="block text-sm font-medium text-slate-700">
              Application name
            </label>
            <div className="flex flex-wrap gap-3">
              <input
                name="appName"
                defaultValue={appName}
                required
                className="min-w-[220px] flex-1 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none ring-teal-500/30 focus:ring-2"
              />
              <button
                type="submit"
                disabled={brandPending}
                className="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                {brandPending ? "Saving..." : "Save name"}
              </button>
            </div>
            {brandState.error && (
              <p className="text-sm text-red-600">{brandState.error}</p>
            )}
            {brandState.success && (
              <p className="text-sm text-teal-700">{brandState.message}</p>
            )}
          </form>

          <form action={logoAction} className="space-y-3">
            <label className="block text-sm font-medium text-slate-700">
              Upload logo
            </label>
            <input
              ref={fileRef}
              type="file"
              name="logo"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              required
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) {
                  setPreview(null);
                  return;
                }
                setPreview(URL.createObjectURL(file));
              }}
              className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-xl file:border-0 file:bg-teal-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-teal-800 hover:file:bg-teal-100"
            />
            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={logoPending}
                className="inline-flex items-center gap-2 rounded-2xl bg-teal-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-teal-700 disabled:opacity-60"
              >
                <Upload className="h-4 w-4" />
                {logoPending ? "Uploading..." : "Upload logo"}
              </button>
              {logoUrl && (
                <button
                  type="button"
                  onClick={async () => {
                    if (!confirm("Remove the logo? This cannot be undone.")) return;
                    await removeLogo();
                    router.refresh();
                  }}
                  className="inline-flex items-center gap-2 rounded-2xl border border-red-100 px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                  Remove
                </button>
              )}
            </div>
            {logoState.error && (
              <p className="text-sm text-red-600">{logoState.error}</p>
            )}
            {logoState.success && (
              <p className="text-sm text-teal-700">{logoState.message}</p>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}
