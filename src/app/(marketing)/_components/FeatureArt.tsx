import type React from "react";

// Small interface illustrations for the "more than a website" section. Decorative only.

export function SiteArt() {
  return (
    <div aria-hidden="true" className="rounded-2xl bg-white p-4 ring-1 ring-line">
      <div className="flex items-center justify-between">
        <span className="h-2.5 w-24 rounded-full bg-navy/80" />
        <span className="rounded-lg bg-electric px-3 py-1.5 text-xs font-bold text-white">Call now</span>
      </div>
      <div className="mt-4 h-3 w-4/5 rounded-full bg-navy/80" />
      <div className="mt-2 h-3 w-3/5 rounded-full bg-navy/80" />
      <div className="play-pop mt-4 inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-xs font-semibold" style={{ "--d": "500ms" } as React.CSSProperties}>
        <span className="text-[#F5A524]">★★★★★</span> 4.9 on Google
      </div>
    </div>
  );
}

export function TextBackArt() {
  return (
    <div aria-hidden="true" className="space-y-2.5 rounded-2xl bg-white p-4 ring-1 ring-line">
      <p className="text-xs font-semibold text-muted">Missed call, 2:14 PM</p>
      <p className="play-pop max-w-[85%] rounded-2xl rounded-bl-md bg-electric px-3.5 py-2.5 text-sm text-white" style={{ "--d": "500ms" } as React.CSSProperties}>
        Sorry we missed your call! How can we help?
      </p>
      <p className="play-pop ml-auto max-w-[80%] rounded-2xl rounded-br-md bg-surface px-3.5 py-2.5 text-sm" style={{ "--d": "1300ms" } as React.CSSProperties}>AC stopped cooling. Can someone come today?</p>
    </div>
  );
}

export function ReceptionistArt() {
  return (
    <div aria-hidden="true" className="rounded-2xl bg-white p-4 ring-1 ring-line">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-navy text-white">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
          </svg>
        </span>
        <div>
          <p className="text-sm font-bold">Incoming call, 9:42 PM</p>
          <p className="text-xs text-success">Answered by your AI receptionist</p>
        </div>
      </div>
      <div className="wave mt-4 flex h-5 items-end gap-1">
        {[6, 14, 9, 18, 12, 20, 8, 15, 10, 17, 7, 12].map((h, i) => (
          <span key={i} className="w-1.5 rounded-full bg-electric/70" style={{ height: h, "--d": `${(i % 5) * -180}ms` } as React.CSSProperties} />
        ))}
      </div>
      <p className="play-pop mt-3 rounded-lg bg-surface px-3 py-2 text-xs font-semibold" style={{ "--d": "900ms" } as React.CSSProperties}>
        Booked: Thursday, 10:00 AM
      </p>
    </div>
  );
}
