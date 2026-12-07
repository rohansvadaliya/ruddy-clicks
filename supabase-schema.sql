-- ============================================================
-- Ruddy.clicks – Database Schema
-- Paste this into your Supabase SQL Editor and run it.
-- ============================================================

-- Settings (single row enforced by check constraint)
create table if not exists public.settings (
  id          integer primary key default 1,
  business_name       text not null default 'Ruddy.clicks',
  business_mobile     text not null default '',
  email               text not null default '',
  address             text not null default '',
  instagram           text not null default '',
  logo_url            text not null default '',
  additional_details  text not null default '',
  admin_name          text not null default 'Admin',
  admin_mobile        text not null default '0000000000',
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint settings_single_row check (id = 1)
);
insert into public.settings (id) values (1) on conflict (id) do nothing;

-- Clients
create table if not exists public.clients (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  mobile     text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Work entries
create table if not exists public.work (
  id             uuid primary key default gen_random_uuid(),
  date           date not null,
  client_id      uuid references public.clients(id) on delete set null,
  client_name    text not null,
  occasion       text not null,
  project_number text not null,
  price          numeric(12, 2) not null default 0,
  reason         text not null default '',
  payment_status text not null default 'UNPAID',
  payment_date   date,
  invoice_number text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint work_payment_status_check check (payment_status in ('PAID', 'UNPAID')),
  constraint work_unique_client_project unique (client_id, project_number)
);

-- Enable Row Level Security (API routes use service_role which bypasses RLS)
alter table public.settings enable row level security;
alter table public.clients  enable row level security;
alter table public.work     enable row level security;

-- Storage bucket for logo image (run after tables)
-- insert into storage.buckets (id, name, public) values ('ruddy-assets', 'ruddy-assets', true)
-- on conflict (id) do nothing;
