// Server-only: small helpers shared by the AI tools.
import type { McpServer } from "@modelcontextprotocol/server";
import type { Session } from "next-auth";
import { z } from "zod";
import { hasPermission } from "@/lib/permissions";

export type ToolContext = { server: McpServer; user: Session["user"] };

type Kind = "read" | "add" | "change" | "delete";

type ToolOptions<S extends z.ZodObject> = {
  /** The user needs one of these. Without it, the AI never sees the tool. */
  permission: string | string[];
  kind: Kind;
  title: string;
  description: string;
  input: S;
  run: (args: z.infer<S>) => Promise<unknown>;
};

/**
 * Offers a tool to the AI, if the key's owner may use it. Tools that change
 * data also go through the website's own actions, which check again.
 */
export function addTool<S extends z.ZodObject>(
  { server, user }: ToolContext,
  name: string,
  { permission, kind, title, description, input, run }: ToolOptions<S>
) {
  if (!hasPermission(user.permissions, permission)) return;

  const schema: z.ZodObject = input;
  server.registerTool(
    name,
    {
      title,
      description,
      inputSchema: schema,
      annotations: {
        readOnlyHint: kind === "read",
        // Lets AI apps ask the person before overwriting or deleting.
        destructiveHint: kind === "change" || kind === "delete",
        openWorldHint: false,
      },
    },
    async (args) => {
      try {
        const result = await run(args as z.infer<S>);
        return { content: [{ type: "text" as const, text: JSON.stringify(result) }] };
      } catch (error) {
        console.error(`[ai] ${name}:`, error);
        const text = error instanceof Error ? error.message : "Something went wrong.";
        return { content: [{ type: "text" as const, text }], isError: true };
      }
    }
  );
}

/** Form data as the website's forms send it. Empty values are left out. */
export function toForm(values: Record<string, string | number | null | undefined>) {
  const form = new FormData();
  for (const [key, value] of Object.entries(values)) {
    if (value !== null && value !== undefined) form.set(key, String(value));
  }
  return form;
}

/** Turns the `{ error }` that form actions return into a thrown error. */
export async function done<R extends { error?: string } | void>(action: Promise<R>) {
  const result = await action;
  if (result?.error) throw new Error(result.error);
  return result;
}

/** Finds a row by name, ignoring case, or explains which names exist. */
export function byName<R extends { name: string }>(rows: R[], name: string, what: string) {
  const wanted = name.trim().toLowerCase();
  const row = rows.find((r) => r.name.trim().toLowerCase() === wanted);
  if (row) return row;
  const names = rows.map((r) => r.name).join(", ") || "none yet";
  throw new Error(`There is no ${what} named "${name}". Existing: ${names}.`);
}
