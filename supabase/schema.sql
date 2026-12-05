create extension if not exists pgcrypto;

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text not null,
  icon_name text not null default 'sparkles',
  min_price numeric(12, 2) not null default 0 check (min_price >= 0),
  max_price numeric(12, 2) not null default 0 check (max_price >= min_price),
  currency text not null default 'PKR',
  requires_file_upload boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'team_member'
    check (role in ('admin', 'team_member')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services(id) on delete restrict,
  assigned_to uuid references public.users(id) on delete set null,
  student_name text not null,
  student_email text not null,
  student_phone text not null,
  university_or_department text not null,
  project_details text not null,
  reference_link text,
  student_budget numeric(12, 2) not null check (student_budget >= 0),
  file_url text,
  status text not null default 'pending'
    check (status in ('pending', 'in_progress', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

alter table public.bookings
  add column if not exists assigned_to uuid references public.users(id) on delete set null;

create index if not exists bookings_created_at_idx on public.bookings (created_at desc);
create index if not exists bookings_status_idx on public.bookings (status);
create index if not exists bookings_email_idx on public.bookings (lower(student_email));
create index if not exists bookings_assigned_to_idx on public.bookings (assigned_to);

alter table public.users enable row level security;
alter table public.services enable row level security;
alter table public.bookings enable row level security;

drop policy if exists "Anyone can view active services" on public.services;
create policy "Anyone can view active services"
  on public.services for select
  using (is_active = true);

insert into public.services
  (title, slug, description, icon_name, min_price, max_price, currency, requires_file_upload)
values
  ('Software & Web Development', 'software-web-development',
   'From polished websites to complete university software projects, get thoughtful help from idea to final demo.',
   'code-2', 5000, 25000, 'PKR', false),
  ('Thesis Printing & Binding', 'thesis-printing-binding',
   'Print-ready theses, dissertations, lecture notes, class notes, handouts, and other study materials with crisp pages, careful finishing, and professional binding.',
   'book-open', 1500, 8000, 'PKR', true)
on conflict (slug) do update set
  title = excluded.title,
  description = excluded.description,
  icon_name = excluded.icon_name,
  min_price = excluded.min_price,
  max_price = excluded.max_price,
  currency = excluded.currency,
  requires_file_upload = excluded.requires_file_upload;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'service-uploads',
  'service-uploads',
  false,
  26214400,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Students can upload service documents" on storage.objects;
create policy "Students can upload service documents"
  on storage.objects for insert
  to anon, authenticated
  with check (
    bucket_id = 'service-uploads'
    and (storage.extension(name) = any (array['pdf', 'doc', 'docx']))
  );
