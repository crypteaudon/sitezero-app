"use client";

import { useEffect, useRef, useState } from "react";
import { ContactForm } from "./ContactForm";

/**
 * Support chat launcher on every marketing page. Messages go to the same inbox as the
 * contact form and are answered by email. Swap in the GoHighLevel chat widget here once
 * the SiteZero GHL account is set up.
 */
export function SupportChat() {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLInputElement>("input[name=name]")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 md:bottom-6 md:right-6">
      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="false"
          aria-labelledby="chat-title"
          className="w-[min(92vw,380px)] overflow-hidden rounded-[20px] bg-white shadow-[0_24px_60px_-12px_rgba(11,27,63,.45)] ring-1 ring-line"
        >
          <div className="flex items-start justify-between gap-4 bg-navy px-5 py-4 text-white">
            <div>
              <p id="chat-title" className="text-lg font-bold">
                Chat with SiteZero
              </p>
              <p className="text-sm text-white/70">Send us a message and we&apos;ll reply by email.</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-1 hover:bg-white/10" aria-label="Close chat">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
          <div className="max-h-[70vh] overflow-y-auto p-5">
            <ContactForm compact source="chat" />
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? "Close chat" : "Questions? Chat with us"}
        className="flex items-center gap-2 rounded-full bg-navy p-4 sm:px-5 sm:py-3.5 font-bold text-white shadow-[0_12px_30px_-8px_rgba(11,27,63,.6)] hover:bg-[#13285a]"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />
        </svg>
        <span className="hidden sm:inline">{open ? "Close" : "Questions? Chat with us"}</span>
      </button>
    </div>
  );
}
