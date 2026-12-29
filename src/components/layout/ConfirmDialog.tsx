"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { CircleAlert, Trash2 } from "lucide-react";

type Question = {
  title: string;
  message: string;
  /** Text of the button that goes ahead. Leave out to only show a message. */
  confirmLabel?: string;
};

let show: ((question: Question) => Promise<boolean>) | null = null;

/** Asks in a styled box. Resolves to true only if the person goes ahead. */
export async function askConfirm(question: Question) {
  return show ? show(question) : false;
}

/** The box used by askConfirm. Rendered once, in the app layout. */
export function ConfirmDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const answerRef = useRef<((confirmed: boolean) => void) | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);

  useEffect(() => {
    show = (next) => {
      const dialog = dialogRef.current;
      if (!dialog || dialog.open) return Promise.resolve(false);
      flushSync(() => setQuestion(next));
      dialog.returnValue = "";
      dialog.showModal();
      return new Promise((resolve) => {
        answerRef.current = resolve;
      });
    };
    return () => {
      show = null;
    };
  }, []);

  const Icon = question?.confirmLabel ? Trash2 : CircleAlert;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="confirm-title"
      aria-describedby="confirm-message"
      onClose={(event) => answerRef.current?.(event.currentTarget.returnValue === "yes")}
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-[32px] bg-[var(--panel)] p-7 text-center text-[var(--ink)] shadow-[0_28px_70px_rgba(0,0,0,0.35)] backdrop:bg-black/45"
    >
      <span
        aria-hidden
        className="mx-auto flex h-16 w-16 -rotate-6 items-center justify-center rounded-[22px] bg-[image:var(--button)] text-[var(--button-ink)]"
      >
        <Icon className="h-8 w-8" strokeWidth={1.75} />
      </span>
      <h2 id="confirm-title" className="mt-5 break-words text-xl font-semibold">
        {question?.title}
      </h2>
      <p id="confirm-message" className="mt-2 break-words text-[15px] leading-relaxed text-[var(--muted)]">
        {question?.message}
      </p>
      {/* The first button gets the focus, so Enter never deletes by accident. */}
      <form method="dialog" className="mt-6 flex justify-center gap-3">
        <button value="no" className="btn btn-soft min-w-28">
          {question?.confirmLabel ? "Cancel" : "OK"}
        </button>
        {question?.confirmLabel && (
          <button value="yes" className="btn btn-delete min-w-28">
            {question.confirmLabel}
          </button>
        )}
      </form>
    </dialog>
  );
}
