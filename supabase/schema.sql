-- =============================================================
-- Qais Photography — Supabase schema
-- Run this once in Supabase: Dashboard → SQL Editor → New query → paste → Run
-- =============================================================

-- ---------- Admins ----------
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

grant execute on function public.is_admin() to anon, authenticated;

-- ---------- Content tables ----------
create table if not exists public.site_settings (
  key text primary key,            -- 'info' or 'images'
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.gallery (
  id uuid primary key default gen_random_uuid(),
  path text not null,              -- file path inside the "media" bucket
  title text not null default '',
  place text not null default '',
  cat text not null default 'wedding' check (cat in ('wedding','mehndi','nikkah','couple')),
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.films (
  id uuid primary key default gen_random_uuid(),
  video_path text,
  poster_path text,
  title text not null default '',
  sub text not null default '',
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  name text not null default '',
  sub text not null default '',
  price int not null default 0,
  featured boolean not null default false,
  features text[] not null default '{}',
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  quote text not null,
  names text not null default '',
  event text not null default '',
  sort int not null default 0,
  created_at timestamptz not null default now()
);

-- Booking form submissions from the public website
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  partner text default '' check (char_length(partner) <= 120),
  phone text not null check (char_length(phone) between 5 and 40),
  email text default '' check (char_length(email) <= 200),
  event_date date,
  package text default '' check (char_length(package) <= 80),
  event_type text default '' check (char_length(event_type) <= 80),
  message text default '' check (char_length(message) <= 3000),
  handled boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- Row Level Security ----------
alter table public.admins        enable row level security;
alter table public.site_settings enable row level security;
alter table public.gallery       enable row level security;
alter table public.films         enable row level security;
alter table public.packages      enable row level security;
alter table public.reviews       enable row level security;
alter table public.enquiries     enable row level security;

-- admins: an admin can see the admin list (nobody can edit it from the website)
drop policy if exists "admins read" on public.admins;
create policy "admins read" on public.admins for select using (public.is_admin());

-- content: everyone reads, only admins write
do $$
declare t text;
begin
  foreach t in array array['site_settings','gallery','films','packages','reviews'] loop
    execute format('drop policy if exists "public read" on public.%I', t);
    execute format('drop policy if exists "admin write" on public.%I', t);
    execute format('create policy "public read" on public.%I for select using (true)', t);
    execute format('create policy "admin write" on public.%I for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- enquiries: anyone can submit (insert only), only admins can read / update / delete
drop policy if exists "anyone can submit" on public.enquiries;
drop policy if exists "admin read"        on public.enquiries;
drop policy if exists "admin update"      on public.enquiries;
drop policy if exists "admin delete"      on public.enquiries;
create policy "anyone can submit" on public.enquiries for insert with check (handled = false);
create policy "admin read"   on public.enquiries for select using (public.is_admin());
create policy "admin update" on public.enquiries for update using (public.is_admin()) with check (public.is_admin());
create policy "admin delete" on public.enquiries for delete using (public.is_admin());

-- ---------- Storage bucket for photos & videos ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 52428800,
        array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "media public read"  on storage.objects;
drop policy if exists "media admin insert" on storage.objects;
drop policy if exists "media admin update" on storage.objects;
drop policy if exists "media admin delete" on storage.objects;
create policy "media public read"  on storage.objects for select using (bucket_id = 'media');
create policy "media admin insert" on storage.objects for insert with check (bucket_id = 'media' and public.is_admin());
create policy "media admin update" on storage.objects for update using (bucket_id = 'media' and public.is_admin());
create policy "media admin delete" on storage.objects for delete using (bucket_id = 'media' and public.is_admin());

-- =============================================================
-- AFTER RUNNING THIS:
-- 1. Authentication → Users → "Add user" → create the admin's email + password
--    (tick "Auto Confirm User").
-- 2. Then run this line (change the email) to make that user an admin:
--
--    insert into public.admins (user_id)
--    select id from auth.users where email = 'qais@example.com';
-- =============================================================
