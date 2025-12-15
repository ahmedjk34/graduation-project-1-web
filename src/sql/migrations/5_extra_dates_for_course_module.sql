ALTER TABLE public.course_modules
ADD COLUMN starts_at TIMESTAMPTZ,
ADD COLUMN ends_at   TIMESTAMPTZ;
