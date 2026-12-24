import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export async function requireAuth() {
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
    redirect("/dashboard?error=unauthorized");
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
