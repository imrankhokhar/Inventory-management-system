import {
  createClient,
  type PostgrestError,
  type SupabaseClient,
} from "@supabase/supabase-js";

/**
 * Server-side Supabase client.
 *
 * Uses the service role key, so it bypasses Row Level Security. Only import
 * this from server code (server components, server actions, route handlers,
 * auth). Never expose SUPABASE_SERVICE_ROLE_KEY to the browser.
 */

const globalForSupabase = globalThis as unknown as {
  supabase: SupabaseClient | undefined;
};

function createServerClient(): SupabaseClient {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Add them to your .env file."
    );
  }

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Returns the shared server-side Supabase client (created on first use). */
export function db(): SupabaseClient {
  if (!globalForSupabase.supabase) {
    globalForSupabase.supabase = createServerClient();
  }
  return globalForSupabase.supabase;
}

export class DbError extends Error {
  code?: string;

  constructor(error: PostgrestError) {
    super(error.message);
    this.name = "DbError";
    this.code = error.code;
  }
}

/** Returns `data` from a Supabase response, or throws if it failed. */
export function unwrap<T>(response: {
  data: unknown;
  error: PostgrestError | null;
}): T {
  if (response.error) {
    throw new DbError(response.error);
  }
  return response.data as T;
}

/** Returns `count` from a `{ count: "exact", head: true }` query, or throws. */
export function unwrapCount(response: {
  count: number | null;
  error: PostgrestError | null;
}): number {
  if (response.error) {
    throw new DbError(response.error);
  }
  return response.count ?? 0;
}

/** True when an error is a Postgres unique-constraint violation. */
export function isUniqueViolation(error: unknown) {
  return error instanceof DbError && error.code === "23505";
}

/** Reads the count from an embedded `relation(count)` select. */
export function embeddedCount(value: unknown): number {
  if (Array.isArray(value) && value[0] && typeof value[0].count === "number") {
    return value[0].count;
  }
  return 0;
}
