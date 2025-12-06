-- Migration: Add attachment URL to assignments table
-- Description: Adds a column to store the Supabase Storage URL for assignment files (PDFs, docs, etc.)

ALTER TABLE public.assignments 
ADD COLUMN attachment_url TEXT;

COMMENT ON COLUMN public.assignments.attachment_url IS 'URL to the assignment file stored in Supabase Storage (assignments bucket)';