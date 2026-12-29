import { Suspense } from "react";
import { getAppSettings } from "@/lib/settings";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const settings = await getAppSettings();

  return (
    <Suspense>
      <LoginForm logoUrl={settings.logoUrl} appName={settings.appName} />
    </Suspense>
  );
}
