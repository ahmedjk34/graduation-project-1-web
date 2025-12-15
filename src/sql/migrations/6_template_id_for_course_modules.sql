ALTER TABLE public.course_modules
ADD COLUMN IF NOT EXISTS template_id UUID REFERENCES public.circuit_templates(id) ON DELETE SET NULL;
