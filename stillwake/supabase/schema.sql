-- Run once in the Supabase SQL editor.
create table if not exists public.videos (
  id uuid primary key,
  created_at timestamptz not null default now(),
  status text not null,          -- submitting, working, saving, ready, failed
  prompt text not null default '',
  move text not null default 'none',
  model text not null,
  settings jsonb not null default '{}',
  job_id text,
  polling_url text,
  progress real,
  cost numeric,
  error text,
  has_poster boolean not null default false
);
create index if not exists videos_created_at on public.videos (created_at desc);

-- Only the app's server (service role key) may read or write. No policies = nobody else.
alter table public.videos enable row level security;
revoke all on public.videos from anon, authenticated;
grant all on public.videos to service_role;

insert into storage.buckets (id, name, public) values ('stillwake', 'stillwake', false)
on conflict (id) do nothing;
