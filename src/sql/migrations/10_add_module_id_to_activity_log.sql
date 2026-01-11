-- Add module_id column to activity_log table for tracking module-related activities
ALTER TABLE public.activity_log
ADD COLUMN module_id UUID REFERENCES public.course_modules(id) ON DELETE SET NULL;

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_activity_module ON public.activity_log(module_id);

