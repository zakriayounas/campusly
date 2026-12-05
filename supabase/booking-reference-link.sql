alter table public.bookings
  add column if not exists reference_link text;
