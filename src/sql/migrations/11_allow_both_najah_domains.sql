-- Migration: Allow both @stu.najah.edu and @najah.edu email domains

-- Drop the existing constraint
ALTER TABLE public.profiles
DROP CONSTRAINT email_domain_najah;

-- Add new constraint to allow both domains
ALTER TABLE public.profiles
ADD CONSTRAINT email_domain_najah CHECK (
  email ILIKE '%@najah.edu' OR
  email ILIKE '%@stu.najah.edu'
);

-- Update comment to document the new constraint
COMMENT ON CONSTRAINT email_domain_najah ON public.profiles IS
'Ensures all email addresses belong to either najah.edu or stu.najah.edu domains';