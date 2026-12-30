"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Plus, Trash2 } from "lucide-react";
import { createApiKey, deleteApiKey, type ApiKeyFormState } from "@/app/actions/api-keys";
import { CopyField } from "@/components/ai/CopyField";
import { askConfirm } from "@/components/layout/ConfirmDialog";
import type { ApiKeyInfo } from "@/lib/api-keys";

const initialState: ApiKeyFormState = {};

const APPS = ["Claude", "ChatGPT", "Other"] as const;

export function KeysManager({ keys, address }: { keys: ApiKeyInfo[]; address: string }) {
  const [state, formAction, creating] = useActionState(createApiKey, initialState);

  return (
    <>
      <section className="surface-card p-6 md:p-8">
        <h2 className="font-display text-lg font-semibold text-slate-900">Create a key</h2>
        <form action={formAction} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <label htmlFor="key-name" className="mb-1.5 block text-sm font-medium text-slate-700">
              Key name
            </label>
            <input
              id="key-name"
              name="name"
              required
              maxLength={60}
              placeholder="e.g. My ChatGPT"
              className="field"
            />
          </div>
          <button type="submit" disabled={creating} className="btn btn-primary">
            <Plus className="h-4 w-4" />
            {creating ? "Creating..." : "Create key"}
          </button>
        </form>
        {state.error && (
          <p role="alert" className="alert alert-error mt-4">
            {state.error}
          </p>
        )}
        {state.key && <NewKey key={state.key} value={state.key} address={address} />}
      </section>

      <section className="surface-card p-6 md:p-8">
        <h2 className="font-display text-lg font-semibold text-slate-900">Your keys</h2>
        {keys.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            You have no keys yet. Create one above to connect your first AI model.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {keys.map((key) => (
              <KeyRow key={key.id} info={key} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function NewKey({ value, address }: { value: string; address: string }) {
  const [app, setApp] = useState<(typeof APPS)[number]>("Claude");

  return (
    <div className="mt-6 space-y-5 rounded-[26px] border-2 border-slate-200 p-5">
      <p className="alert alert-ok">
        Your key is ready. Copy it now, because it won&apos;t be shown again.
      </p>
      <CopyField label="Key" value={value} />

      <div>
        <p className="mb-2 text-sm font-medium text-slate-700">Where will you use it?</p>
        <div className="flex flex-wrap gap-2">
          {APPS.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={app === name}
              onClick={() => setApp(name)}
              className={`btn btn-sm ${app === name ? "btn-primary" : "btn-soft"}`}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      {app === "Claude" && (
        <div className="space-y-4">
          <CopyField label="Address" value={address} />
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-600">
            <li>In Claude, open Customize, then Connectors.</li>
            <li>Choose Add, then Add custom connector, and paste the address.</li>
            <li>
              For sign-in, choose API key and paste the key. Send it as &quot;Authorization:
              Bearer&quot;.
            </li>
            <li>
              If there is no API key choice, choose No sign-in. Then add a request header named
              authorization with the value Bearer, a space and your key.
            </li>
          </ol>
          <CopyField
            label="Or run this for Claude Code"
            value={`claude mcp add --transport http inventory ${address} --header "Authorization: Bearer ${value}"`}
          />
          <p className="alert alert-warn">
            On a Claude Team or Enterprise plan, a connector&apos;s key is shared by the whole
            organization. Everyone there would act as you, so don&apos;t add your own key.
          </p>
        </div>
      )}

      {app === "ChatGPT" && (
        <div className="space-y-4">
          <CopyField label="Private link" value={`${address}/${value}`} />
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-600">
            <li>In ChatGPT on the web, open Plugins.</li>
            <li>Press the plus button, then Add custom MCP server.</li>
            <li>Paste the private link as the server URL.</li>
            <li>For authentication, choose No authentication, then create and install it.</li>
          </ol>
          <p className="alert alert-warn">
            This link contains your key. Anyone who has it can act as you, so never share it.
          </p>
        </div>
      )}

      {app === "Other" && (
        <div className="space-y-4">
          <CopyField label="Address" value={address} />
          <CopyField label="Header" value={`Authorization: Bearer ${value}`} />
          <p className="text-sm text-slate-600">
            Works with any AI app or bot that supports MCP over HTTP. If it can&apos;t send a
            header, use the private link shown under ChatGPT.
          </p>
        </div>
      )}
    </div>
  );
}

const day = (value: string) =>
  new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function KeyRow({ info }: { info: ApiKeyInfo }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  async function handleDelete() {
    const confirmed = await askConfirm({
      title: `Delete "${info.name}"?`,
      message: "Any AI model using this key loses access immediately. This cannot be undone.",
      confirmLabel: "Delete",
    });
    if (!confirmed) return;

    startTransition(async () => {
      const result = await deleteApiKey(info.id).catch(() => ({
        error: "Could not delete the key. Please try again.",
      }));
      if (result.error) await askConfirm({ title: "Not deleted", message: result.error });
      router.refresh();
    });
  }

  return (
    <li className="tone-violet flex items-center gap-4 rounded-[20px] border-2 border-slate-200 p-3">
      <span className="tone-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]">
        <KeyRound className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-slate-900">{info.name}</p>
        <p className="text-xs text-slate-500">
          Ends in {info.hint}. Created {day(info.createdAt)}.{" "}
          {info.lastUsedAt ? `Last used ${day(info.lastUsedAt)}.` : "Not used yet."}
        </p>
      </div>
      <button
        type="button"
        onClick={handleDelete}
        disabled={pending}
        className="icon-btn icon-btn-danger"
        title="Delete"
        aria-label={`Delete key ${info.name}`}
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </li>
  );
}
