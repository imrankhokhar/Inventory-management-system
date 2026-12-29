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
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px] border-2 border-slate-200 bg-white text-slate-900 md:hidden"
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
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[272px] max-w-[85vw] bg-transparent p-2 backdrop:bg-black/45"
      >
        <Sidebar {...props} onNavigate={close} />
        <button
          type="button"
          onClick={close}
          aria-label="Close menu"
          className="absolute right-4 top-8 flex h-11 w-11 items-center justify-center rounded-[16px] bg-[var(--panel)] text-slate-600 hover:bg-slate-50"
        >
          <X className="h-5 w-5" />
        </button>
      </dialog>
    </>
  );
}
