// Server-only: the user behind an AI request, for as long as it is being handled.
import { AsyncLocalStorage } from "node:async_hooks";
import type { Session } from "next-auth";

/**
 * Set only by the AI connection (/api/mcp) after it has checked a key.
 * requireAuth() reads it, so an AI goes through the same permission checks as
 * the website, as the user who owns the key.
 */
export const keySession = new AsyncLocalStorage<Session>();
