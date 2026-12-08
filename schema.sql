-- NMIET Campus Connect — Supabase PostgreSQL Schema & Row-Level Security (RLS)
-- Run this in your Supabase SQL Editor if connecting a live Supabase backend.
-- Note: Never put the service_role key in client-side code. Use only the anon key.

create extension if not exists "pgcrypto";

-- 1. Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  mobile text unique not null,
  full_name text not null,
  role text not null default 'student' check (role in ('student', 'coordinator', 'staff', 'admin')),
  approved boolean not null default true,
  academic_year text check (academic_year in ('First', 'Second', 'Third', 'Fourth')),
  division text check (division ~ '^[A-Z]$'),
  roll_number text check (roll_number ~ '^\d{2}$'),
  created_at timestamptz not null default now(),
  constraint unique_student_roll_per_div unique (academic_year, division, roll_number)
);

-- Helper function to read current user's role safely in RLS
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() and approved = true;
$$;

-- 2. Campus structure (Admin-managed)
create table if not exists public.campus_config (
  id text primary key default 'main',
  wings jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- 3. Complaints
create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  wing text not null,
  floor text not null,
  location_type text not null,
  classroom_number text,
  location_label text not null,
  description text not null,
  photo_url text,
  suggested_category text not null default 'General',
  category text not null default 'General',
  suggested_priority text not null default 'Medium' check (suggested_priority in ('Urgent', 'High', 'Medium', 'Low')),
  priority text not null default 'Medium' check (priority in ('Urgent', 'High', 'Medium', 'Low')),
  priority_reason text,
  priority_accepted boolean not null default false,
  safety_flag boolean not null default false,
  duplicate_group_id text,
  status text not null default 'Submitted' check (
    status in ('Submitted', 'Under Review', 'In Progress', 'Resolved', 'Rejected', 'More Info Needed')
  ),
  assigned_staff_id uuid references public.profiles(id) on delete set null,
  internal_note text,
  history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Lost & Found Items
create table if not exists public.lost_found_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('lost', 'found')),
  item_name text not null,
  color text,
  characteristics text,
  description text,
  photo_url text,
  event_date date not null,
  wing text not null,
  floor text not null,
  location_type text not null,
  classroom_number text,
  location_label text not null,
  status text not null default 'Available' check (
    status in ('Available', 'Claimed', 'Returned', 'Closed')
  ),
  claimed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Private Messages (strictly scoped to sender & recipient)
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.lost_found_items(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

-- Revoke default public/anon broad grants and enable strict RLS on every table
revoke all on all tables in schema public from anon, authenticated;

alter table public.profiles enable row level security;
alter table public.campus_config enable row level security;
alter table public.complaints enable row level security;
alter table public.lost_found_items enable row level security;
alter table public.messages enable row level security;

-- PROFILES POLICIES
-- Users can read their own profile; coordinators/admins can view profiles for verification/management.
-- Note: Never expose mobile numbers in public/student queries; use a sanitized view if needed.
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id or public.current_user_role() in ('coordinator', 'admin'));

create policy "profiles_insert_self_student_only"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id and role = 'student');

create policy "profiles_update_admin_only"
  on public.profiles for update
  to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- CAMPUS CONFIG POLICIES
create policy "campus_select_authenticated"
  on public.campus_config for select
  to authenticated
  using (true);

create policy "campus_modify_admin_only"
  on public.campus_config for all
  to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- COMPLAINTS POLICIES
-- Students see only their own complaints; Staff see only assigned tasks; Coordinators & Admins see all.
create policy "complaints_select_scoped"
  on public.complaints for select
  to authenticated
  using (
    auth.uid() = user_id
    or (public.current_user_role() = 'staff' and assigned_staff_id = auth.uid())
    or public.current_user_role() in ('coordinator', 'admin')
  );

create policy "complaints_insert_student_own"
  on public.complaints for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "complaints_update_coordinator_admin_staff"
  on public.complaints for update
  to authenticated
  using (
    public.current_user_role() in ('coordinator', 'admin')
    or (public.current_user_role() = 'staff' and assigned_staff_id = auth.uid())
  );

-- LOST & FOUND POLICIES
-- Authenticated users can browse Lost & Found; only poster (or admin/coordinator) updates item,
-- or a student claiming an Available item.
create policy "items_select_authenticated"
  on public.lost_found_items for select
  to authenticated
  using (true);

create policy "items_insert_own"
  on public.lost_found_items for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "items_update_owner_or_claimant"
  on public.lost_found_items for update
  to authenticated
  using (
    auth.uid() = user_id
    or auth.uid() = claimed_by
    or (status = 'Available' and auth.uid() is not null)
    or public.current_user_role() in ('coordinator', 'admin')
  );

-- PRIVATE MESSAGES POLICIES
-- Strictly visible ONLY to sender and recipient. Phone numbers are never stored in messages.
create policy "messages_select_participants_only"
  on public.messages for select
  to authenticated
  using (auth.uid() = sender_id or auth.uid() = recipient_id);

create policy "messages_insert_sender_only"
  on public.messages for insert
  to authenticated
  with check (
    auth.uid() = sender_id
    and sender_id <> recipient_id
    and exists (
      select 1 from public.lost_found_items i
      where i.id = item_id and i.status in ('Available', 'Claimed')
    )
  );
