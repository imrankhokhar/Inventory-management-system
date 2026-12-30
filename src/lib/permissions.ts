import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { keySession } from "@/lib/key-session";
import { PERMISSION_DEFINITIONS } from "@/lib/permission-keys";

export async function requireAuth() {
  // Requests from an AI model carry a key instead of a login cookie.
  const fromKey = keySession.getStore();
  if (fromKey) return fromKey;

  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  return session;
}

export async function requirePermission(permission: string | string[]) {
  const session = await requireAuth();
  const required = Array.isArray(permission) ? permission : [permission];
  const hasAccess = required.some((key) =>
    session.user.permissions.includes(key)
  );

  if (!hasAccess) {
    // An AI model can't follow a redirect, so tell it what is missing.
    if (keySession.getStore()) {
      const names = PERMISSION_DEFINITIONS.filter((p) => required.includes(p.key)).map(
        (p) => `"${p.name}"`
      );
      throw new Error(`Not allowed: this needs the ${names.join(" or ")} permission.`);
    }
    // The dashboard needs a permission too; without it, use the profile page,
    // which only needs a login (otherwise this would redirect forever).
    redirect(
      session.user.permissions.includes("dashboard.view")
        ? "/dashboard?error=unauthorized"
        : "/profile"
    );
  }

  return session;
}

export function hasPermission(
  permissions: string[] | undefined,
  permission: string | string[]
) {
  if (!permissions?.length) return false;
  const required = Array.isArray(permission) ? permission : [permission];
  return required.some((key) => permissions.includes(key));
}
