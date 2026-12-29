"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { saveContent, type ActionState } from "../actions";
import type { ServiceItem } from "@/lib/types";
import { btn } from "./ui";
import { useDraft } from "./LivePreview";
import { SectionsFields, type SectionsValues } from "./SectionsFields";
import { ReviewsPicker, type ReviewOption } from "./ReviewsPicker";
import { ServicePagesFields, type ServicePageItem } from "./ServicePagesFields";

export interface ContentValues {
  headline: string;
  subheadline: string;
  about: string;
  services: ServiceItem[];
  areas: string[];
  showOpenDays: boolean;
  photos: string[];
  logo?: { url: string; light?: boolean };
  /** Higher-ticket trades: whether request forms ask for a rough budget (null = trade doesn't ask) */
  askBudget: boolean | null;
  /** True when the logo is one the owner uploaded (only those can be removed) */
  ownLogo: boolean;
}

const field = "w-full rounded-xl border-2 border-line bg-white px-4 py-3 text-base text-navy placeholder:text-muted/70 focus:border-electric focus:outline-none";
const label = "mb-1.5 block font-bold";
const section = "rounded-[20px] border border-line bg-white p-6 shadow-[0_1px_2px_rgba(11,27,63,.06),0_8px_24px_rgba(11,27,63,.08)] md:p-8";

export function ContentForm({
  initial,
  sections,
  reviews,
  pages,
}: {
  initial: ContentValues;
  sections: SectionsValues;
  reviews: { options: ReviewOption[]; picks: string[] };
  /** Service pages, on plans that have them */
  pages: ServicePageItem[] | null;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveContent, { status: "idle" });
  const [services, setServices] = useState(initial.services);
  const [areas, setAreas] = useState(initial.areas);
  const [area, setArea] = useState("");
  const [photos, setPhotos] = useState(initial.photos);
  const [newPhotos, setNewPhotos] = useState<string[]>([]);
  const draft = useDraft();

  // Services and areas live in state: send them to the preview when they change (not on first render).
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    draft({ services, serviceAreas: areas }, "services");
  }, [services, areas, draft]);

  const setService = (i: number, patch: Partial<ServiceItem>) => setServices((list) => list.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const move = (i: number, by: number) =>
    setServices((list) => {
      const next = [...list];
      const [s] = next.splice(i, 1);
      next.splice(i + by, 0, s);
      return next;
    });
  const addArea = () => {
    const a = area.trim();
    if (a && !areas.some((x) => x.toLowerCase() === a.toLowerCase())) setAreas([...areas, a]);
    setArea("");
  };

  return (
    <form
      action={action}
      className="flex flex-col gap-6"
      onInput={(e) => {
        // Words typed at the top of the page and in About go to the live preview.
        const t = e.target as HTMLInputElement;
        if (t.name === "headline" || t.name === "subheadline") draft({ [t.name]: t.value }, "top");
        else if (t.name === "about") draft({ about: t.value }, "about-title");
      }}
    >
      <input type="hidden" name="services" value={JSON.stringify(services)} />
      <input type="hidden" name="areas" value={JSON.stringify(areas)} />
      <input type="hidden" name="keepPhotos" value={JSON.stringify(photos)} />

      <section className={section}>
        <h2 className="text-xl font-extrabold">Top of your page</h2>
        <div className="mt-5 flex flex-col gap-5">
          <div>
            <label htmlFor="headline" className={label}>Headline</label>
            <input id="headline" name="headline" defaultValue={initial.headline} placeholder="Your design’s own headline" maxLength={120} className={field} />
          </div>
          <div>
            <label htmlFor="subheadline" className={label}>Line under the headline</label>
            <textarea id="subheadline" name="subheadline" defaultValue={initial.subheadline} placeholder="Your design’s own wording" maxLength={220} rows={2} className={field} />
          </div>
          <p className="text-sm text-muted">Leave either one empty to keep the wording your design already uses.</p>
        </div>
      </section>

      <section className={section}>
        <h2 className="text-xl font-extrabold">About your business</h2>
        <label htmlFor="about" className="sr-only">About your business</label>
        <textarea
          id="about"
          name="about"
          defaultValue={initial.about}
          rows={6}
          maxLength={1500}
          placeholder="Who you are, how long you've been doing this, and what customers can count on."
          className={`${field} mt-4`}
        />
      </section>

      <section className={section}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-xl font-extrabold">Services</h2>
          <button type="button" disabled={services.length >= 12} onClick={() => setServices([...services, { title: "", description: "" }])} className={`${btn.secondary} ${btn.small}`}>
            Add a service
          </button>
        </div>
        <ol className="mt-5 flex flex-col gap-4">
          {services.map((s, i) => (
            <li key={i} className="grid gap-3 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-[1fr_auto]">
              <div className="flex flex-col gap-3">
                <label className="sr-only" htmlFor={`svc-${i}`}>Service {i + 1} name</label>
                <input id={`svc-${i}`} value={s.title} onChange={(e) => setService(i, { title: e.target.value })} maxLength={60} placeholder="Service name" className={field} />
                <label className="sr-only" htmlFor={`svc-d-${i}`}>Service {i + 1} description</label>
                <textarea id={`svc-d-${i}`} value={s.description} onChange={(e) => setService(i, { description: e.target.value })} maxLength={220} rows={2} placeholder="One or two sentences" className={field} />
              </div>
              <div className="flex gap-2 sm:flex-col">
                <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className={`${btn.secondary} ${btn.small}`} aria-label={`Move ${s.title || "service"} up`}>Up</button>
                <button type="button" disabled={i === services.length - 1} onClick={() => move(i, 1)} className={`${btn.secondary} ${btn.small}`} aria-label={`Move ${s.title || "service"} down`}>Down</button>
                <button type="button" disabled={services.length === 1} onClick={() => setServices(services.filter((_, j) => j !== i))} className={`${btn.secondary} ${btn.small}`} aria-label={`Remove ${s.title || "service"}`}>Remove</button>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className={section}>
        <h2 className="text-xl font-extrabold">Areas you serve</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {areas.map((a) => (
            <li key={a} className="flex items-center gap-1 rounded-full bg-sky py-1 pr-1 pl-3.5 font-semibold text-electric-deep">
              {a}
              <button type="button" onClick={() => setAreas(areas.filter((x) => x !== a))} aria-label={`Remove ${a}`} className="grid h-7 w-7 place-items-center rounded-full hover:bg-white">
                ×
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex gap-3">
          <label htmlFor="area" className="sr-only">Add a city or neighborhood</label>
          <input
            id="area"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addArea();
              }
            }}
            maxLength={40}
            placeholder="Add a city or neighborhood"
            className={field}
          />
          <button type="button" onClick={addArea} className={btn.secondary}>Add</button>
        </div>
        <label className="mt-5 flex items-center gap-3 font-semibold">
          <input type="checkbox" name="showOpenDays" defaultChecked={initial.showOpenDays} className="h-5 w-5 accent-electric" />
          Show my opening days from Google
        </label>
        {initial.askBudget !== null && (
          <label className="mt-3 flex items-center gap-3 font-semibold">
            <input type="checkbox" name="askBudget" defaultChecked={initial.askBudget} className="h-5 w-5 accent-electric" />
            Ask customers for a rough budget on request forms
          </label>
        )}
      </section>

      <section className={section}>
        <h2 className="text-xl font-extrabold">Photos</h2>
        <p className="mt-1 text-muted">Your own photos show first, before any from Google or our stock pictures. Up to 12.</p>
        {photos.length > 0 && (
          <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {photos.map((p, i) => (
              <li key={p} className="relative overflow-hidden rounded-xl border border-line">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p} alt={`Your photo ${i + 1}`} className="aspect-square w-full object-cover" />
                <button type="button" onClick={() => setPhotos(photos.filter((x) => x !== p))} className="absolute top-2 right-2 rounded-full bg-white/95 px-3 py-1 text-sm font-bold shadow">
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
        <label className="mt-5 block">
          <span className={label}>Add photos</span>
          <input
            type="file"
            name="newPhotos"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setNewPhotos(Array.from(e.target.files ?? []).map((f) => f.name))}
            className="block w-full text-sm file:mr-4 file:rounded-xl file:border-0 file:bg-sky file:px-4 file:py-2.5 file:font-bold file:text-electric-deep"
          />
        </label>
        {newPhotos.length > 0 && <p className="mt-2 text-sm text-muted">{newPhotos.length} ready to upload when you save.</p>}
      </section>

      <section className={section}>
        <h2 className="text-xl font-extrabold">Logo</h2>
        {initial.logo && (
          <div className="mt-4 flex flex-wrap items-center gap-5">
            {!initial.ownLogo && <p className="w-full text-sm text-muted">We found this logo on your old website.</p>}
            <div className={`grid h-20 w-44 place-items-center rounded-xl border border-line p-3 ${initial.logo.light ? "bg-navy" : "bg-white"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={initial.logo.url} alt="Your current logo" className="max-h-full max-w-full object-contain" />
            </div>
            {initial.ownLogo && (
              <label className="flex items-center gap-3 font-semibold">
                <input type="checkbox" name="removeLogo" className="h-5 w-5 accent-electric" />
                Remove this logo
              </label>
            )}
          </div>
        )}
        <label className="mt-5 block">
          <span className={label}>{initial.logo ? "Replace your logo" : "Upload your logo"}</span>
          <input type="file" name="logo" accept="image/jpeg,image/png,image/webp" className="block w-full text-sm file:mr-4 file:rounded-xl file:border-0 file:bg-sky file:px-4 file:py-2.5 file:font-bold file:text-electric-deep" />
        </label>
        <label className="mt-4 flex items-center gap-3 font-semibold">
          <input type="checkbox" name="logoLight" defaultChecked={initial.logo?.light} className="h-5 w-5 accent-electric" />
          My logo is light (white or pale) and needs a dark background
        </label>
      </section>

      <SectionsFields initial={sections} />
      <ReviewsPicker options={reviews.options} initial={reviews.picks} />
      {pages && <ServicePagesFields items={pages} />}

      <div className="sticky bottom-0 -mx-5 flex flex-wrap items-center gap-4 border-t border-line bg-surface/95 px-5 py-4 backdrop-blur md:-mx-10 md:px-10">
        <button type="submit" disabled={pending} className={btn.primary}>
          {pending ? "Saving…" : "Save changes"}
        </button>
        <p role="status" aria-live="polite" className={`text-sm ${state.status === "error" ? "font-semibold text-danger" : "text-muted"}`}>
          {state.message}
        </p>
      </div>
    </form>
  );
}
