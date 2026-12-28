/** Where people land after signing in or signing up. */
export const AFTER_LOGIN_PATH = "/inventories";

/**
 * Returns `target` only if it is a page of this app. Anything else, such as a
 * link to another website, becomes the default page.
 */
export function safeRedirectPath(target: string | null) {
  if (!target?.startsWith("/")) return AFTER_LOGIN_PATH;
  try {
    // The browser reads "//site", "/\site" and similar as another website, so
    // let the same URL rules decide instead of checking the text.
    const base = "http://app.invalid";
    const url = new URL(target, base);
    const path = url.pathname + url.search + url.hash;
    return url.origin === base && !path.startsWith("//") ? path : AFTER_LOGIN_PATH;
  } catch {
    return AFTER_LOGIN_PATH;
  }
}
