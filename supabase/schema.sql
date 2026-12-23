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

create or replace function public.is_digital_khairpur_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'); $$;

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
create policy "Users can read own profile" on public.profiles for select to authenticated using (id = auth.uid() or public.is_digital_khairpur_admin());

drop policy if exists "Anyone can submit reports" on public.community_reports;
create policy "Anyone can submit reports" on public.community_reports for insert to anon, authenticated with check (
  length(category) between 1 and 80 and length(area) <= 90 and length(details) between 1 and 700
);
drop policy if exists "Admins can read reports" on public.community_reports;
create policy "Admins can read reports" on public.community_reports for select to authenticated using (public.is_digital_khairpur_admin());
drop policy if exists "Admins can update reports" on public.community_reports;
create policy "Admins can update reports" on public.community_reports for update to authenticated using (public.is_digital_khairpur_admin()) with check (public.is_digital_khairpur_admin());

drop policy if exists "Anyone can submit volunteer interest" on public.volunteer_interests;
create policy "Anyone can submit volunteer interest" on public.volunteer_interests for insert to anon, authenticated with check (
  length(display_name) between 1 and 50 and length(area) <= 80 and length(interest) between 1 and 100
);
drop policy if exists "Admins can read volunteer interests" on public.volunteer_interests;
create policy "Admins can read volunteer interests" on public.volunteer_interests for select to authenticated using (public.is_digital_khairpur_admin());

-- IMPORTANT: After creating your account, promote only your own user UUID to admin:
-- update public.profiles set role = 'admin' where id = 'YOUR_AUTH_USER_UUID';
