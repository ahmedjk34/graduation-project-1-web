-- Migration: Add Google OAuth field to profiles table
-- Supports Google login with Najah domain verification
-- From what I read, the email could change, so this is the correct thing to store and use in DB

-- Add google_sub column (nullable, stores Google OIDC "sub" stable user id)
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS google_sub TEXT;

-- Create unique index for google_sub (allows multiple NULLs in Postgres)
-- This ensures one Google account can only be linked to one profile
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_google_sub_unique
ON public.profiles (google_sub)
WHERE google_sub IS NOT NULL;