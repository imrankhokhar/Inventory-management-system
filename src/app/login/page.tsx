import { Suspense } from "react";
import { getAppSettings } from "@/lib/settings";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const settings = await getAppSettings();

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(20,184,166,0.16),transparent_42%),radial-gradient(circle_at_bottom_right,rgba(14,165,233,0.14),transparent_38%)]" />
      <Suspense
        fallback={
          <div className="w-full max-w-md rounded-[28px] border border-white/70 bg-white/90 p-8 text-center text-sm text-slate-500 shadow-xl dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-400">
            Loading sign-in...
          </div>
        }
      >
        <LoginForm logoUrl={settings.logoUrl} appName={settings.appName} />
      </Suspense>
    </div>
  );
}
