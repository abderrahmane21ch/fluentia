-- ==========================================================================
-- Fluentia: Supabase schema (students, progress, live-lesson bookings)
--
-- How to use: Supabase dashboard > SQL Editor > New query > paste this
-- whole file > Run. It is safe to run on a fresh project. See README.md,
-- section "Cloud database (Supabase)", for the rest of the setup.
--
-- Tables
--   profiles   one row per account (name, email, role: student/teacher/admin)
--   progress   one JSON document per student (the same shape the app keeps
--              in localStorage), with a version counter for safe syncing
--   bookings   live lessons; the database itself refuses overlapping lessons
--
-- Security: Row Level Security is on for every table. Students can only read
-- and change their own rows. A teacher (role = 'teacher') can read every
-- student. The public can only see *which times are taken*, never who booked.
-- ==========================================================================

create schema if not exists private;

-- ---------------------------------------------------------------- profiles
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  email        text,
  display_name text not null default '',
  role         text not null default 'student' check (role in ('student', 'teacher', 'admin')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
-- Students may change their display name only: never their role or email.
grant update (display_name) on table public.profiles to authenticated;

-- Create the profile automatically when someone signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 60));
  return new; -- the role is never read from user metadata (users can edit it)
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Is the signed-in user the teacher? (Lives in a private schema, so it is not
-- callable through the API, and reads profiles without RLS recursion.)
create or replace function private.is_staff()
returns boolean
language sql stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role in ('teacher', 'admin')
  );
$$;
revoke execute on function private.is_staff() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_staff() to authenticated;

create or replace function private.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end; $$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute procedure private.touch_updated_at();

-- ---------------------------------------------------------------- progress
create table if not exists public.progress (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  version    integer not null default 1,
  updated_at timestamptz not null default now(),
  constraint progress_size check (pg_column_size(data) < 1000000) -- 1 MB per student
);
alter table public.progress enable row level security;
revoke all on table public.progress from anon, authenticated;
grant select, insert, update, delete on table public.progress to authenticated;

drop trigger if exists progress_touch on public.progress;
create trigger progress_touch before update on public.progress
  for each row execute procedure private.touch_updated_at();

-- Save the progress document only if nobody else saved since we last read it.
-- Returns {"ok": true, "version": n} on success, or {"ok": false, "version": n,
-- "data": {...}} with the server copy on a conflict, so the app can merge.
create or replace function public.save_progress(p_data jsonb, p_base_version integer)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare r public.progress;
begin
  insert into public.progress as p (user_id, data, version)
  values ((select auth.uid()), p_data, coalesce(p_base_version, 0) + 1)
  on conflict (user_id) do update
     set data = excluded.data, version = p.version + 1
     where p.version = p_base_version
  returning * into r;

  if r.user_id is not null then
    return jsonb_build_object('ok', true, 'version', r.version);
  end if;
  select * into r from public.progress where user_id = (select auth.uid());
  return jsonb_build_object('ok', false, 'version', r.version, 'data', r.data);
end;
$$;
revoke execute on function public.save_progress(jsonb, integer) from public, anon;
grant execute on function public.save_progress(jsonb, integer) to authenticated;

-- ---------------------------------------------------------------- bookings
create table if not exists public.bookings (
  id          text primary key check (char_length(id) between 4 and 40),
  student_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  lesson_type text not null default 'standard',
  topic       text check (char_length(topic) <= 80),
  note        text check (char_length(note) <= 500),
  status      text not null default 'upcoming' check (status in ('upcoming', 'cancelled')),
  created_at  timestamptz not null default now(),
  constraint bookings_valid_range check (ends_at > starts_at and ends_at - starts_at <= interval '3 hours'),
  -- Two active lessons can never overlap, even if two students click at once.
  constraint bookings_no_overlap
    exclude using gist (tstzrange(starts_at, ends_at, '[)') with &&)
    where (status <> 'cancelled')
);
create index if not exists bookings_student_id_idx on public.bookings (student_id);
alter table public.bookings enable row level security;
revoke all on table public.bookings from anon, authenticated;
grant select, insert on table public.bookings to authenticated;
grant update (status) on table public.bookings to authenticated;

-- Which times are taken (no names, emails or notes). Used by the booking page.
create or replace function public.get_booked_slots(p_from timestamptz, p_to timestamptz)
returns table (starts_at timestamptz, ends_at timestamptz)
language sql stable
security definer set search_path = ''
as $$
  select b.starts_at, b.ends_at
  from public.bookings b
  where b.status <> 'cancelled'
    and b.starts_at < p_to and b.ends_at > p_from
    and p_to - p_from <= interval '60 days'
  order by b.starts_at
  limit 1000;
$$;
revoke execute on function public.get_booked_slots(timestamptz, timestamptz) from public;
grant execute on function public.get_booked_slots(timestamptz, timestamptz) to anon, authenticated;

-- Let a student delete their own account (profile, progress and bookings
-- are removed by "on delete cascade").
create or replace function public.delete_my_account()
returns void
language sql
security definer set search_path = ''
as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ---------------------------------------------------------------- policies
drop policy if exists "profiles: read own or staff" on public.profiles;
create policy "profiles: read own or staff" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id or (select private.is_staff()));

drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "progress: read own or staff" on public.progress;
create policy "progress: read own or staff" on public.progress
  for select to authenticated
  using ((select auth.uid()) = user_id or (select private.is_staff()));

drop policy if exists "progress: insert own" on public.progress;
create policy "progress: insert own" on public.progress
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "progress: update own" on public.progress;
create policy "progress: update own" on public.progress
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "progress: delete own" on public.progress;
create policy "progress: delete own" on public.progress
  for delete to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "bookings: read own or staff" on public.bookings;
create policy "bookings: read own or staff" on public.bookings
  for select to authenticated
  using ((select auth.uid()) = student_id or (select private.is_staff()));

drop policy if exists "bookings: create own" on public.bookings;
create policy "bookings: create own" on public.bookings
  for insert to authenticated
  with check ((select auth.uid()) = student_id and status = 'upcoming' and starts_at > now());

drop policy if exists "bookings: cancel own" on public.bookings;
create policy "bookings: cancel own" on public.bookings
  for update to authenticated
  using ((select auth.uid()) = student_id)
  with check ((select auth.uid()) = student_id);

drop policy if exists "bookings: staff manage" on public.bookings;
create policy "bookings: staff manage" on public.bookings
  for update to authenticated
  using ((select private.is_staff()))
  with check ((select private.is_staff()));

-- ---------------------------------------------------------------- teacher
-- After you have signed up on the site with your own email, run this once
-- (replace the email) to give your account the teacher dashboard:
--
--   update public.profiles set role = 'teacher'
--   where id = (select id from auth.users where email = 'you@example.com');
