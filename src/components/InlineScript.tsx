"use client";

/**
 * Inline <script> that runs during the initial HTML parse (before first paint)
 * without triggering React's "Encountered a script tag" dev warning.
 *
 * On the server it renders as text/javascript so the browser executes it.
 * On the client it renders as text/plain so React doesn't treat it as a
 * script; suppressHydrationWarning covers the type mismatch.
 * Pattern from the Next.js "Preventing flash before hydration" guide.
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
