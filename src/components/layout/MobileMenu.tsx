"use client";

import { useRef } from "react";
import { Menu, X } from "lucide-react";
import { Sidebar } from "@/components/layout/Sidebar";

type MobileMenuProps = {
  permissions: string[];
  userName: string;
  roleName: string;
  logoUrl?: string | null;
  appName: string;
};

/** Menu button for small screens, where the sidebar is hidden. */
export function MobileMenu(props: MobileMenuProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        aria-label="Open menu"
        aria-haspopup="dialog"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 md:hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* A modal dialog keeps focus inside and closes with Escape. */}
      <dialog
        ref={dialogRef}
        aria-label="Menu"
        onClick={(event) => {
          // Only a tap outside the menu lands on the dialog itself.
          if (event.target === event.currentTarget) close();
        }}
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[272px] max-w-[85vw] bg-transparent p-0 backdrop:bg-slate-950/60"
      >
        <Sidebar {...props} onNavigate={close} />
        <button
          type="button"
          onClick={close}
          aria-label="Close menu"
          className="absolute right-2 top-6 flex h-11 w-11 items-center justify-center rounded-xl text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </dialog>
    </>
  );
}
