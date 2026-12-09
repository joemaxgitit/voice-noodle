-- ============================================================
-- Preflight practice: each attempt a sales rep hands in (lib/preflight.ts).
-- The check runs on the server against the answer key; this keeps the
-- answers and the result. Reps add and read their own; managers and admins
-- read their side's reps. Safe to run more than once.
-- ============================================================
set lock_timeout = '5s';

create table if not exists public.preflight_attempts (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.orgs(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  client_no  integer not null check (client_no between 1 and 5),
  answers    jsonb not null,
  result     jsonb not null,
  score      integer not null,
  created_at timestamptz not null default now()
);
create index if not exists preflight_attempts_user_idx on public.preflight_attempts(user_id, created_at desc);

alter table public.preflight_attempts enable row level security;

drop policy if exists preflight_own_insert on public.preflight_attempts;
create policy preflight_own_insert on public.preflight_attempts
for insert to authenticated
with check (user_id = auth.uid() and org_id = public.my_org_id());

drop policy if exists preflight_own_read on public.preflight_attempts;
create policy preflight_own_read on public.preflight_attempts
for select to authenticated
using (user_id = auth.uid());

drop policy if exists preflight_admin_read on public.preflight_attempts;
create policy preflight_admin_read on public.preflight_attempts
for select to authenticated
using (public.is_admin() and org_id = public.my_org_id() and public.can_see_person(user_id));

notify pgrst, 'reload schema';

select count(*) as preflight_attempts from public.preflight_attempts;
