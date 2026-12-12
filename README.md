# SiteZero app

One Next.js app that serves the SiteZero generator, the claim page and every customer website.
Customer sites are records in Supabase rendered by an industry template, so a new preview is a
database insert, not a deploy.

The outbound engine (lead finding, audits, cold email) lives in `crypteaudon/sitezero`.

## Run it

```bash
npm install
cp .env.example .env.local   # optional: everything works in demo mode without keys
npm run dev
```

- http://localhost:3000/start — the generator (type a business name, give an email, get a site)
- http://localhost:3000/s/demo-hvac — sample sites: `demo-hvac`, `demo-plumbing`, `demo-roofing`,
  `demo-electrical`, `demo-pest-control`
- http://demo-roofing.localhost:3000 — the subdomain form of a preview
- http://localhost:3000/claim/<slug> — plan picker for a generated site

Demo mode: without `GOOGLE_PLACES_API_KEY` the search returns the five sample businesses; without
Supabase new sites live in memory until the server restarts.

## How requests are routed (`src/proxy.ts`)

| Host | Serves |
| --- | --- |
| app domain, `localhost`, `*.vercel.app` | the app (`/start`, `/claim/...`, `/s/<slug>`) |
| `<slug>.<NEXT_PUBLIC_PREVIEW_DOMAIN>` | that customer's site |
| `<slug>.localhost` | that customer's site (local testing) |
| any other host | the site whose `custom_domain` matches |

Customer sites are single pages for now, so every path on a customer host shows the same page.

## Layout

```
src/proxy.ts                 host-based routing
src/app/(marketing)/         marketing site: home, start (generator), pricing, examples, faq,
                             contact, audit, privacy, terms; shared nav, footer and support chat
src/lib/marketing.ts         marketing copy, FAQs and TESTIMONIALS (real quotes only; hidden while empty)
src/lib/inbox.ts             saves contact/chat messages and audit requests
src/app/start/               generator page, client flow, server actions (search, create)
src/app/s/[site]/page.tsx    renders any customer site (slug, or @domain for custom domains)
src/app/claim/[slug]/        plan picker; records the choice until Stripe is connected
src/app/api/photo/route.ts   streams Google Places photos without exposing the key
src/lib/
  types.ts                   Site, BusinessData, Industry
  industries.ts              industry profiles: default services, FAQs, detection keywords
  places.ts                  Google Places API (New) search + details, demo fallback
  sites.ts                   data access (Supabase or in-memory), cached reads, preview creation
  plans.ts                   tiers and prices ($47 / $97 / $247; setup $297 / $497 / $597)
  demo-data.ts               fictional sample businesses
src/lib/stock.ts             illustrative Unsplash photos per trade (used only when a business has no photos)
src/templates/
  kit.tsx                    shared modern sections driven by a per-template Theme (colors, fonts, radius)
  hvac.tsx, plumbing.tsx, roofing.tsx, electrical.tsx, pest-control.tsx
                             each sets its Theme and adds its trade's signature section
  shared/                    model builder, preview bar, request form, contact details, JSON-LD, pest drawings
public/samples/              screenshots of the sample sites, used on /start
supabase/schema.sql          tables: sites, generator_leads, claim_intents, contact_messages, audit_requests
```

## Content rules (don't break these)

- Customer sites only show facts we can source: Google Business Profile data or what the owner tells us.
- No invented stats, years in business, licenses, guarantees, "free" offers or testimonials.
- Default service lists and FAQs are generic and editable (`content.services`).
- Sample sites are always labeled as fictional, and their sample reviews are labeled too.
- Previews are `noindex` until claimed.
- Stock photos (Unsplash License) only fill in when the business has no Google photos, and each one
  carries an "Illustrative photo" label.

## Adding an industry

1. Add the id to `INDUSTRIES` in `src/lib/types.ts`.
2. Add a profile in `src/lib/industries.ts` (keywords, Google types, services, FAQs).
3. Build `src/templates/<id>.tsx` (start from the closest one: set a Theme, reuse `kit.tsx`, add one signature section).
   Add stock photos for it in `src/lib/stock.ts`.
4. Register it in `src/templates/index.ts` and add a sample to `src/lib/demo-data.ts`.

## Deploy (Vercel)

1. Import the repo into the Vercel team "SiteZero"; add the env vars from `.env.example`.
2. Run `supabase/schema.sql` in the Supabase SQL editor.
3. Domains: add the app domain, and a wildcard `*.<preview domain>` (needs Vercel nameservers on
   the preview domain; keep it separate from `mysitezero.com`, which carries Google Workspace email).
4. Customer custom domains are added to the same Vercel project (API: `POST /v10/projects/{id}/domains`).

## Not built yet

- Legal pages (/privacy, /terms) are drafts for a lawyer to review; terms assume Georgia law.
- Support chat stores messages for email replies; swap in the GoHighLevel chat widget when ready.
- The audit page collects requests; the automated audit scorer comes later.

- Stripe Checkout + webhook (claim page currently saves the plan choice to `claim_intents`).
- On payment: set `status = 'active'`, create the GoHighLevel sub-account, embed GHL form/chat/booking.
- Email: "your preview is ready" + nurture sequence for `generator_leads`.
- Owner dashboard for edits; custom domain connection flow.
- Engine integration: the outbound engine should insert into `sites` (source `outbound`, with a
  `claim_token`) instead of cloning a template repo per lead; claim links then carry `?t=<token>`,
  which waives the setup fee.
- Google Places photo author attributions (required by Google's terms when photos are shown).
- Rate limiting on the generator beyond the email gate and honeypot.
