-- Create enum type for user roles
create type public.user_role as enum ('student', 'instructor', 'admin');

create table public.profiles (
  -- use auth.users.id as the primary key
  id uuid not null primary key
    references auth.users (id) on delete cascade,

  full_name    text,
  role         public.user_role,
  created_at   timestamptz not null default now()
);
