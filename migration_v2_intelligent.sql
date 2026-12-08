-- NMIET Campus Connect — Backward-Compatible Migration v2 (Four Intelligent Features)
-- Preserves all existing profiles, complaints, lost_found_items, and messages records.

-- 1. Lost & Found enhancements (colour, identifiable characteristics)
alter table if exists public.lost_found_items
  add column if not exists color text,
  add column if not exists characteristics text;

-- 2. Stored Lost & Found match suggestions (advisory only; never auto-confirms ownership)
create table if not exists public.item_matches (
  id uuid primary key default gen_random_uuid(),
  lost_item_id uuid not null references public.lost_found_items(id) on delete cascade,
  found_item_id uuid not null references public.lost_found_items(id) on delete cascade,
  score integer not null check (score between 0 and 100),
  confidence_label text not null check (confidence_label in ('Strong possible match', 'Potential match', 'Low-confidence match')),
  reasons jsonb not null default '[]'::jsonb,
  engine_mode text not null default 'rule-fallback',
  created_at timestamptz not null default now(),
  unique (lost_item_id, found_item_id)
);

-- 3. Complaints enhancements (smart prioritization + duplicate grouping)
alter table if exists public.complaints
  add column if not exists suggested_priority text default 'Medium' check (suggested_priority in ('Urgent', 'High', 'Medium', 'Low')),
  add column if not exists priority text default 'Medium' check (priority in ('Urgent', 'High', 'Medium', 'Low')),
  add column if not exists priority_reason text,
  add column if not exists priority_accepted boolean not null default false,
  add column if not exists safety_flag boolean not null default false,
  add column if not exists duplicate_group_id text;

-- 4. Complaint similarity pairs (for Coordinator review; never deletes or merges originals)
create table if not exists public.complaint_similarities (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  related_complaint_id uuid not null references public.complaints(id) on delete cascade,
  similarity_score integer not null check (similarity_score between 0 and 100),
  explanation text not null,
  created_at timestamptz not null default now(),
  unique (complaint_id, related_complaint_id)
);

-- RLS for new tables
revoke all on public.item_matches from anon, authenticated;
revoke all on public.complaint_similarities from anon, authenticated;

alter table public.item_matches enable row level security;
alter table public.complaint_similarities enable row level security;

create policy "item_matches_select_authenticated"
  on public.item_matches for select
  to authenticated
  using (true);

create policy "complaint_similarities_coord_admin_only"
  on public.complaint_similarities for all
  to authenticated
  using (public.current_user_role() in ('coordinator', 'admin'))
  with check (public.current_user_role() in ('coordinator', 'admin'));
