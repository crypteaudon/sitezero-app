"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { previewDraft } from "../actions";
import { btn } from "./ui";

type Draft = Record<string, unknown>;

/** Opens the reloaded preview at the section being edited (the page streams in, so a #hash alone doesn't land). */
function scrollPreview(frame: HTMLIFrameElement, anchor: string) {
  if (!anchor) return;
  const go = (tries: number) => {
    const el = frame.contentDocument?.getElementById(anchor);
    if (el) el.scrollIntoView({ block: "center" });
    else if (tries > 0) setTimeout(() => go(tries - 1), 150);
  };
  go(10);
}

/** Where on the page an edit shows, so the preview opens there: "top", "services", "faq-title"… */
type Anchor = string;

/** `path`: which preview page shows the edit (the home page unless a service page is being edited). */
const DraftContext = createContext<(patch: Draft, anchor?: Anchor, path?: string) => void>(() => {});

/** Lets any form on the Content page send its unsaved values to the live preview. */
export const useDraft = () => useContext(DraftContext);

/**
 * Wraps the Content page. Forms report unsaved changes with useDraft(); about a second after the
 * owner stops typing, the draft is stored and the preview reloads with it. Opening the preview
 * makes room for it beside the forms on wide screens and covers the page on phones.
 */
export function LivePreview({ children, siteUrl }: { children: ReactNode; siteUrl: string }) {
  const [open, setOpen] = useState(false);
  const [device, setDevice] = useState<"phone" | "desktop">("phone");
  const [version, setVersion] = useState(0);
  const [saving, setSaving] = useState(false);
  const draft = useRef<Draft>({});
  const [anchor, setAnchor] = useState<Anchor>("");
  const [path, setPath] = useState("/edit-preview");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const update = useCallback((patch: Draft, at?: Anchor, page = "/edit-preview") => {
    draft.current = { ...draft.current, ...patch };
    if (at) setAnchor(at);
    setPath(page);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      setSaving(true);
      const res = await previewDraft(draft.current).catch(() => ({ ok: false }));
      setSaving(false);
      if (res.ok) setVersion((v) => v + 1);
    }, 900);
  }, []);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <DraftContext.Provider value={update}>
      <div className={open ? "lg:pr-[min(46vw,620px)]" : ""}>{children}</div>

      {!open && (
        <button type="button" onClick={() => setOpen(true)} className={`${btn.primary} fixed bottom-24 right-5 z-40 shadow-lg md:bottom-8`}>
          Preview my site
        </button>
      )}

      {open && (
        <aside aria-label="Live preview" className="fixed inset-0 z-50 flex flex-col border-l border-line bg-surface lg:inset-y-0 lg:left-auto lg:right-0 lg:w-[min(46vw,620px)]">
          <div className="flex flex-wrap items-center gap-2 border-b border-line bg-white px-4 py-3">
            <p className="mr-auto font-extrabold">
              Preview
              <span className="ml-2 text-sm font-normal text-muted">{saving ? "Updating…" : version ? "Unsaved changes shown" : "Your site as it is now"}</span>
            </p>
            <div role="group" aria-label="Preview size" className="flex rounded-xl border-2 border-line p-0.5">
              {(["phone", "desktop"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={device === d}
                  onClick={() => setDevice(d)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-bold ${device === d ? "bg-navy text-white" : "text-navy"}`}
                >
                  {d === "phone" ? "Phone" : "Computer"}
                </button>
              ))}
            </div>
            <a href={siteUrl} target="_blank" rel="noopener" className={`${btn.secondary} ${btn.small}`}>
              Open live site
            </a>
            <button type="button" onClick={() => setOpen(false)} className={`${btn.secondary} ${btn.small}`}>
              Close
            </button>
          </div>
          <div className="flex flex-1 justify-center overflow-hidden p-3">
            <div className={device === "phone" ? "h-full w-[390px] max-w-full" : "h-full w-full"}>
              {device === "desktop" ? (
                // A computer-width page, scaled down to fit the panel.
                <div className="relative h-full w-full overflow-hidden rounded-xl border border-line bg-white">
                  <iframe
                    key={`d-${version}`}
                    title="Your site on a computer"
                    src={`${path}?v=${version}`}
                    onLoad={(e) => scrollPreview(e.currentTarget, anchor)}
                    className="absolute left-0 top-0 h-[200%] w-[200%] origin-top-left scale-50 border-0"
                  />
                </div>
              ) : (
                <iframe key={`p-${version}`} title="Your site on a phone" src={`${path}?v=${version}`} onLoad={(e) => scrollPreview(e.currentTarget, anchor)} className="h-full w-full rounded-[22px] border-4 border-navy bg-white" />
              )}
            </div>
          </div>
          <p className="border-t border-line bg-white px-4 py-2.5 text-sm text-muted">Changes show here as you type. Your real site only changes when you press Save.</p>
        </aside>
      )}
    </DraftContext.Provider>
  );
}
