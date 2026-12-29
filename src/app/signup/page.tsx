import { getAppSettings } from "@/lib/settings";
import { SignupForm } from "./SignupForm";

export const dynamic = "force-dynamic";

export default async function SignupPage() {
  const settings = await getAppSettings();

  return <SignupForm logoUrl={settings.logoUrl} appName={settings.appName} />;
}
