-- Migration: Add email domain constraint for najah.edu

-- Add check constraint to ensure email ends with @najah.edu
ALTER TABLE public.profiles 
ADD CONSTRAINT email_domain_najah CHECK (email ILIKE '%@najah.edu');

-- Optional: Add comment to document the constraint
COMMENT ON CONSTRAINT email_domain_najah ON public.profiles IS 
'Ensures all email addresses belong to najah.edu domain';