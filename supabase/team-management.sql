create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'team_member'
    check (role in ('admin', 'team_member')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.users enable row level security;

alter table public.bookings
  add column if not exists assigned_to uuid references public.users(id) on delete set null;

create index if not exists bookings_assigned_to_idx
  on public.bookings (assigned_to);
