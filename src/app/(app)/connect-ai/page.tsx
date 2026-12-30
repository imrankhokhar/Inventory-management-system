import { headers } from "next/headers";
import { KeysManager } from "@/components/ai/KeysManager";
import { PageHeader } from "@/components/layout/PageHeader";
import { isKeyTableMissing, listApiKeys, type ApiKeyInfo } from "@/lib/api-keys";
import { PERMISSION_DEFINITIONS } from "@/lib/permission-keys";
import { requireAuth } from "@/lib/permissions";

export default async function ConnectAiPage() {
  const session = await requireAuth();
  const { permissions, roleName } = session.user;

  let keys: ApiKeyInfo[] = [];
  let tableMissing = false;
  try {
    keys = await listApiKeys(session.user.id);
  } catch (error) {
    if (!isKeyTableMissing(error)) throw error;
    tableMissing = true;
  }

  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "";
  const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(host);
  const protocol = requestHeaders.get("x-forwarded-proto")?.split(",")[0] ?? (isLocal ? "http" : "https");

  const allowed = PERMISSION_DEFINITIONS.filter(
    ({ key }) => permissions.includes(key) && !["dashboard.view", "settings.view"].includes(key)
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        icon="ai"
        title="Connect AI"
        description="Let Claude, ChatGPT or your own bot work in this system for you, with your permissions."
      />

      {tableMissing && (
        <p className="alert alert-warn">
          AI connections aren&apos;t switched on yet. The &quot;ApiKey&quot; table has to be added
          in Supabase first.
        </p>
      )}
      {isLocal && (
        <p className="alert alert-info">
          This app is running on your computer, so only AI programs on this computer can reach it.
          Claude and ChatGPT on the web need the app to be online, with an https address.
        </p>
      )}

      <section className="surface-card p-6 md:p-8">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          What your AI can do
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          The same as you, as {roleName}. If your role changes, your AI&apos;s access changes too.
        </p>
        {allowed.length > 0 ? (
          <ul className="mt-4 flex flex-wrap gap-2">
            {allowed.map(({ key, name }) => (
              <li
                key={key}
                className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700"
              >
                {name}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-slate-600">
            Your role has no permissions an AI could use. Ask an Admin to change it.
          </p>
        )}
        <p className="mt-4 text-sm text-slate-500">
          The AI company receives the data your AI reads here. Changes your AI makes are saved
          under your name.
        </p>
      </section>

      <KeysManager keys={keys} address={`${protocol}://${host}/api/mcp`} />
    </div>
  );
}
