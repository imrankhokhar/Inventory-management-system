"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ImagePlus, Trash2, Upload } from "lucide-react";
import { askConfirm } from "@/components/layout/ConfirmDialog";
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
      <section className="surface-card p-6">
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
    <section className="surface-card p-6 md:p-7">
      <div className="mb-6">
        <h2 className="font-display text-xl font-semibold text-slate-900">
          Logo & app identity
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Upload a logo for the login screen and sidebar menu.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-6">
          <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-3xl bg-white ring-1 ring-slate-100">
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
            <label htmlFor="appName" className="block text-sm font-medium text-slate-700">
              Application name
            </label>
            <div className="flex flex-wrap gap-3">
              <input
                id="appName"
                name="appName"
                defaultValue={appName}
                required
                className="field min-w-[220px] flex-1"
              />
              <button
                type="submit"
                disabled={brandPending}
                className="btn btn-primary"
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
              className="file-field"
            />
            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={logoPending}
                className="btn btn-primary"
              >
                <Upload className="h-4 w-4" />
                {logoPending ? "Uploading..." : "Upload logo"}
              </button>
              {logoUrl && (
                <button
                  type="button"
                  onClick={async () => {
                    const confirmed = await askConfirm({
                      title: "Remove the logo?",
                      message: "This cannot be undone.",
                      confirmLabel: "Remove",
                    });
                    if (!confirmed) return;
                    await removeLogo();
                    router.refresh();
                  }}
                  className="btn btn-danger"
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
