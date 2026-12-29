"use client";

import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";

export function SignOutButton() {
  return (
    <button
      type="button"
      onClick={() => signOut({ callbackUrl: "/login" })}
      className="btn btn-soft btn-sm"
    >
      <LogOut className="h-4 w-4" />
      Sign out
    </button>
  );
}
