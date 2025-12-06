-- Migration: Add password field to profiles table
-- Note: added default password for existing rows to avoid breaking existing users

-- STEP 0.5 [This to undo the old part of the migration, where password was added as pure text 123456]
ALTER TABLE public.profiles 
DROP COLUMN IF EXISTS password;

-- Step 1: Add password column with a temporary default for existing rows
ALTER TABLE public.profiles 
ADD COLUMN password TEXT DEFAULT '$2a$10$ONODF3G2vjz1DSrt9A4SUeijORXJQ5Qc.hqlSn18SHkyDva/0Ssuy'; -- Default is bcrypt hash for '123456'

-- Step 2: Remove the default so new rows must provide a password
ALTER TABLE public.profiles 
ALTER COLUMN password DROP DEFAULT;

-- Step 3: Make the column NOT NULL
ALTER TABLE public.profiles 
ALTER COLUMN password SET NOT NULL;

-- Step 4: Add minimum length constraint
ALTER TABLE public.profiles 
ADD CONSTRAINT password_min_length CHECK (char_length(password) >= 6);