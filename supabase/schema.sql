-- SiteZero app schema. Idempotent: safe to run again in the Supabase SQL editor.
-- The app uses the service role key on the server only; RLS is on with no public policies.

create extension if not exists pgcrypto;

create table if not exists public.sites (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  status text not null default 'preview' check (status in ('preview', 'active', 'cancelled')),
  industry text not null,
  source text not null default 'inbound' check (source in ('inbound', 'outbound')),
  place_id text,
  owner_email text,
  business jsonb not null,
  content jsonb not null default '{}'::jsonb,
  custom_domain text unique,
  claim_token text,
  plan text check (plan in ('site', 'leads', 'ai')),
  stripe_customer_id text,
  stripe_subscription_id text,
  ghl_location_id text,
  preview_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Dashboard access: a private owner link (until every customer signs in through the SiteZero app)
-- and the GoHighLevel account a site belongs to.
alter table public.sites add column if not exists manage_token text;
create unique index if not exists sites_manage_token_idx on public.sites (manage_token) where manage_token is not null;
create unique index if not exists sites_ghl_location_id_idx on public.sites (ghl_location_id) where ghl_location_id is not null;

create index if not exists sites_place_id_idx on public.sites (place_id);
create index if not exists sites_status_idx on public.sites (status);

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists sites_touch on public.sites;
create trigger sites_touch before update on public.sites
  for each row execute function public.touch_updated_at();

-- Email gate on the generator. Feeds the nurture sequence.
create table if not exists public.generator_leads (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  site_slug text not null references public.sites (slug) on delete cascade,
  place_id text,
  created_at timestamptz not null default now()
);
create index if not exists generator_leads_email_idx on public.generator_leads (email);
create index if not exists generator_leads_site_slug_idx on public.generator_leads (site_slug);

-- Plan choices from the claim page, until Stripe checkout is connected.
create table if not exists public.claim_intents (
  id uuid primary key default gen_random_uuid(),
  site_slug text not null references public.sites (slug) on delete cascade,
  plan text not null,
  done_for_you boolean not null default false,
  outbound boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists claim_intents_site_slug_idx on public.claim_intents (site_slug);

alter table public.sites enable row level security;
alter table public.generator_leads enable row level security;
alter table public.claim_intents enable row level security;

-- Marketing site: contact form and support chat messages.
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  business text,
  topic text not null,
  message text not null,
  source text not null default 'contact' check (source in ('contact', 'chat')),
  created_at timestamptz not null default now()
);

-- Marketing site: "audit your website" requests.
create table if not exists public.audit_requests (
  id uuid primary key default gen_random_uuid(),
  website text not null,
  email text not null,
  created_at timestamptz not null default now()
);

alter table public.contact_messages enable row level security;
alter table public.audit_requests enable row level security;

-- Public bucket for customer logos copied from their current websites (server writes only).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-assets', 'site-assets', true, 2097152, array['image/png','image/jpeg','image/gif','image/webp','image/svg+xml'])
on conflict (id) do nothing;

-- The paid plan a claimed site is on ('site', 'leads' or 'ai'). Null for previews.
alter table public.sites add column if not exists plan text check (plan in ('site', 'leads', 'ai'));

-- Checkout hand-off (Dec 26): the buyer's email and billing period, and when GoHighLevel created
-- their account (matched by email) and the site went live.
alter table public.claim_intents add column if not exists email text;
alter table public.claim_intents add column if not exists period text not null default 'monthly';
alter table public.claim_intents add column if not exists ghl_location_id text;
alter table public.claim_intents add column if not exists fulfilled_at timestamptz;
create index if not exists claim_intents_email_idx on public.claim_intents (lower(email)) where fulfilled_at is null;

-- Preview outreach through Instantly (Dec 26): one row per address per campaign.
create table if not exists public.outreach_sends (
  id uuid primary key default gen_random_uuid(),
  site_slug text not null,
  email text not null,               -- lowercase
  first_name text,
  campaign_id text not null,
  instantly_lead_id text,
  status text not null default 'queued',  -- queued | stopped | failed
  stop_reason text,                  -- claimed | removed
  error text,
  created_at timestamptz not null default now(),
  stopped_at timestamptz
);
create unique index if not exists outreach_sends_email_campaign_idx on public.outreach_sends (lower(email), campaign_id);
create index if not exists outreach_sends_slug_idx on public.outreach_sends (site_slug);
alter table public.outreach_sends enable row level security;

-- Discount codes: which Stripe promotion code a checkout used, and what it paid.
alter table public.claim_intents
  add column if not exists stripe_session_id text,
  add column if not exists discount_code text,
  add column if not exists discount_amount numeric(10,2),
  add column if not exists amount_total numeric(10,2);
create index if not exists claim_intents_discount_code_idx on public.claim_intents (discount_code) where discount_code is not null;

-- Spam protection: one row per public form submission (hashed IP only), for rate limits and a record of what was blocked.
create table if not exists public.form_hits (
  id bigint generated always as identity primary key,
  form text not null,
  ip_hash text not null,
  blocked text,
  created_at timestamptz not null default now()
);
create index if not exists form_hits_lookup_idx on public.form_hits (form, ip_hash, created_at desc);
alter table public.form_hits enable row level security;

-- Requests sent through a live customer website's form (shown on the owner's Leads page).
create table if not exists public.site_leads (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  name text not null,
  phone text not null,
  service text,
  budget text,
  message text,
  page text,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  emailed boolean not null default false
);
create index if not exists site_leads_site_created on public.site_leads (site_id, created_at desc);
alter table public.site_leads enable row level security;

-- Website requests sent on to the owner's GoHighLevel account (contact + inbox message).
alter table site_leads add column if not exists ghl_contact_id text, add column if not exists ghl_synced boolean not null default false;

-- Unsaved Content-page edits for the dashboard's live preview (one row per site).
create table if not exists site_drafts (
  site_id uuid primary key references sites(id) on delete cascade,
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table site_drafts enable row level security;

-- Messages from SiteZero to paying customers (dashboard inbox), one row per recipient for read tracking.
create table if not exists public.customer_messages (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  link_url text,
  link_label text,
  audience jsonb not null default '{}'::jsonb,
  recipients int not null default 0,
  sent_by text not null,
  created_at timestamptz not null default now()
);
alter table public.customer_messages enable row level security;

create table if not exists public.customer_message_recipients (
  message_id uuid not null references public.customer_messages(id) on delete cascade,
  site_id uuid not null references public.sites(id) on delete cascade,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (message_id, site_id)
);
create index if not exists customer_message_recipients_site_idx on public.customer_message_recipients (site_id, created_at desc);
alter table public.customer_message_recipients enable row level security;

-- AI visibility reports: what ChatGPT, Gemini and Perplexity say when asked for the business's trade and town.
create table if not exists public.ai_reports (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  kind text not null check (kind in ('full','teaser')),
  status text not null default 'running' check (status in ('running','done','failed')),
  prompts jsonb not null default '[]'::jsonb,
  answers jsonb not null default '[]'::jsonb,
  summary jsonb,
  error text,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index if not exists ai_reports_site_idx on public.ai_reports (site_id, created_at desc);
alter table public.ai_reports enable row level security;

-- Optional dashboard passwords for site owners (scrypt hashes). Server-only; no RLS policies.
create table if not exists public.owner_passwords (
  email text primary key check (email = lower(email)),
  hash text not null,
  failed_count int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.owner_passwords enable row level security;

-- Design grade of a lead's current website (from screenshots), separate from audit_score.
alter table public.sitezero_leads add column if not exists design_score int, add column if not exists design_label text, add column if not exists design_json jsonb, add column if not exists design_error text;

-- Cookieless visit and click counts for customer sites (visitor = daily salted hash, no personal data).
create table if not exists public.site_events (
  id bigint generated always as identity primary key,
  site_id uuid not null references public.sites(id) on delete cascade,
  kind text not null check (kind in ('visit','call','text','email','directions','quote','booking')),
  path text, source text, device text, visitor text,
  created_at timestamptz not null default now()
);
create index if not exists site_events_site_time on public.site_events (site_id, created_at desc);
create index if not exists site_events_dedupe on public.site_events (site_id, visitor, kind, created_at desc);
alter table public.site_events enable row level security;
