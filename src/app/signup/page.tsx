import { getAppSettings } from "@/lib/settings";
import { SignupForm } from "./SignupForm";

export const dynamic = "force-dynamic";

export default async function SignupPage() {
  const settings = await getAppSettings();

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-[-10%] top-[-10%] h-80 w-80 rounded-full bg-teal-400/20 blur-3xl" />
        <div className="absolute bottom-[-10%] right-[-5%] h-96 w-96 rounded-full bg-cyan-400/15 blur-3xl" />
      </div>
      <SignupForm logoUrl={settings.logoUrl} appName={settings.appName} />
    </div>
  );
}
