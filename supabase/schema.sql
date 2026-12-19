create table public.diaries (
 user_id uuid primary key references auth.users on delete cascade,
 snapshot jsonb not null,
 saved_at timestamptz not null default now()
);
alter table public.diaries enable row level security;
revoke all on public.diaries from anon, authenticated;
grant select, insert, update, delete on public.diaries to authenticated;
create policy own_diary on public.diaries for all to authenticated
 using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
