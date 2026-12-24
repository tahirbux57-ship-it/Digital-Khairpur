-- Run this entire script in Supabase Dashboard → SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('member','admin')),
  created_at timestamptz not null default now()
);
create or replace function public.create_profile_for_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$ begin
  insert into public.profiles(id, role) values (new.id, 'member') on conflict (id) do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile after insert on auth.users
for each row execute procedure public.create_profile_for_new_user();

-- Keep the admin helper in a non-exposed schema. The function returns only a boolean
-- and is used by RLS policies; it is not a public Data API RPC.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;
create or replace function private.is_digital_khairpur_admin()
returns boolean language sql stable security definer set search_path = ''
as $ select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'); $;
revoke all on function private.is_digital_khairpur_admin() from public;
grant execute on function private.is_digital_khairpur_admin() to anon, authenticated;

create table if not exists public.community_reports (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  area text not null default '',
  details text not null,
  status text not null default 'received' check (status in ('received','reviewing','in_progress','resolved','referred')),
  created_at timestamptz not null default now()
);
create table if not exists public.volunteer_interests (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  area text not null default '',
  interest text not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.community_reports enable row level security;
alter table public.volunteer_interests enable row level security;

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile" on public.profiles for select to authenticated using (id = auth.uid() or (select private.is_digital_khairpur_admin()));

drop policy if exists "Anyone can submit reports" on public.community_reports;
create policy "Anyone can submit reports" on public.community_reports for insert to anon, authenticated with check (
  length(category) between 1 and 80 and length(area) <= 90 and length(details) between 1 and 700
);
drop policy if exists "Admins can read reports" on public.community_reports;
create policy "Admins can read reports" on public.community_reports for select to authenticated using ((select private.is_digital_khairpur_admin()));
drop policy if exists "Admins can update reports" on public.community_reports;
create policy "Admins can update reports" on public.community_reports for update to authenticated using ((select private.is_digital_khairpur_admin())) with check ((select private.is_digital_khairpur_admin()));

drop policy if exists "Anyone can submit volunteer interest" on public.volunteer_interests;
create policy "Anyone can submit volunteer interest" on public.volunteer_interests for insert to anon, authenticated with check (
  length(display_name) between 1 and 50 and length(area) <= 80 and length(interest) between 1 and 100
);
drop policy if exists "Admins can read volunteer interests" on public.volunteer_interests;
create policy "Admins can read volunteer interests" on public.volunteer_interests for select to authenticated using ((select private.is_digital_khairpur_admin()));

-- IMPORTANT: After creating your account, promote only your own user UUID to admin:
-- update public.profiles set role = 'admin' where id = 'YOUR_AUTH_USER_UUID';


-- Moderated public community announcements.
create table if not exists public.community_announcements (
  id uuid primary key default gen_random_uuid(),
  update_type text not null check (length(update_type) between 1 and 80),
  title text not null check (length(title) between 1 and 100),
  area text not null default '' check (length(area) <= 80),
  event_date date,
  details text not null check (length(details) between 1 and 900),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  published_at timestamptz
);
alter table public.community_announcements enable row level security;
grant select, insert, update on public.community_announcements to anon, authenticated;
create policy "Anyone can submit announcements"
on public.community_announcements for insert to anon, authenticated
with check (
  length(update_type) between 1 and 80
  and length(title) between 1 and 100
  and length(area) <= 80
  and length(details) between 1 and 900
  and status = 'pending'
  and published_at is null
);
create policy "Public and admins can read announcements"
on public.community_announcements for select to anon, authenticated
using (status = 'approved' or (select private.is_digital_khairpur_admin()));
create policy "Admins can moderate announcements"
on public.community_announcements for update to authenticated
using ((select private.is_digital_khairpur_admin()))
with check ((select private.is_digital_khairpur_admin()));

-- Trigger-only and internal helpers are not public RPC endpoints.
revoke execute on function public.create_profile_for_new_user() from public, anon, authenticated;
revoke execute on function public.is_digital_khairpur_admin() from public, anon, authenticated;
