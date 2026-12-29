"use client";

import { useEffect, useState } from "react";
import { CircleAlert } from "lucide-react";

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
type Message = { text: string; top: number; left: number; maxWidth: number };

const MESSAGE_ID = "form-message";

/** The field's label, also when the label isn't linked to it. */
function labelOf(field: Field) {
  let label: Element | null = field.labels?.[0] ?? null;
  for (let el = field.parentElement; !label && el && el !== field.form; el = el.parentElement) {
    label = el.querySelector("label");
  }
  return label?.textContent?.replace("*", "").trim() || "This field";
}

function messageFor(field: Field) {
  if (field.validity.valueMissing) {
    return field.type === "file" ? "Choose a file first." : `${labelOf(field)} is required.`;
  }
  if (field.type === "email" && field.validity.typeMismatch) {
    return "Enter a valid email address, like name@example.com.";
  }
  return field.validationMessage;
}

/**
 * Replaces the browser's own "please fill in this field" boxes, which can't be
 * styled, with one that matches the login and sign-up pages. Works for every
 * form in the app.
 */
export function FormMessages() {
  const [message, setMessage] = useState<Message | null>(null);

  useEffect(() => {
    let current: Field | null = null;
    let handled = false;

    const close = () => {
      if (!current) return;
      current.removeAttribute("aria-invalid");
      current.removeAttribute("aria-describedby");
      current = null;
      setMessage(null);
    };

    const onInvalid = (event: Event) => {
      const field = event.target as Field;
      if (!field.form || field.getClientRects().length === 0) return;
      event.preventDefault();

      // Every invalid field reports at once; show only the first.
      if (handled) return;
      handled = true;
      setTimeout(() => (handled = false));

      close();
      field.focus({ preventScroll: true });
      let box = field.getBoundingClientRect();
      if (box.top < 110 || box.bottom > window.innerHeight - 110) {
        field.scrollIntoView({ block: "center" });
        box = field.getBoundingClientRect();
      }

      current = field;
      field.setAttribute("aria-invalid", "true");
      field.setAttribute("aria-describedby", MESSAGE_ID);
      const left = Math.max(16, box.left);
      setMessage({
        text: messageFor(field),
        top: box.bottom + window.scrollY + 12,
        left: left + window.scrollX,
        maxWidth: Math.min(368, Math.max(box.width, 260), document.documentElement.clientWidth - left - 16),
      });
    };

    const onInput = (event: Event) => {
      if (current && (event.target as Field).form === current.form) close();
    };

    document.addEventListener("invalid", onInvalid, true); // It doesn't bubble.
    document.addEventListener("input", onInput);
    document.addEventListener("focusout", close);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("invalid", onInvalid, true);
      document.removeEventListener("input", onInput);
      document.removeEventListener("focusout", close);
      window.removeEventListener("resize", close);
    };
  }, []);

  if (!message) return null;

  const { text, ...position } = message;
  return (
    <div
      key={`${position.top}-${text}`}
      id={MESSAGE_ID}
      role="alert"
      style={position}
      className="absolute z-50 flex items-center gap-3 rounded-[20px] border-2 border-[var(--field-line)] bg-[var(--accent-soft)] py-2.5 pl-2.5 pr-4 text-sm font-medium leading-5 text-[var(--ink)] shadow-[0_16px_36px_var(--shadow-tint)] transition duration-200 ease-out starting:-translate-y-1.5 starting:opacity-0 motion-reduce:transition-none"
    >
      <span
        aria-hidden
        className="absolute -top-[9px] left-6 h-4 w-4 rotate-45 rounded-tl-[5px] border-l-2 border-t-2 border-[var(--field-line)] bg-[var(--accent-soft)]"
      />
      <span
        aria-hidden
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[image:var(--button)] text-[var(--button-ink)]"
      >
        <CircleAlert className="h-5 w-5" />
      </span>
      {text}
    </div>
  );
}
