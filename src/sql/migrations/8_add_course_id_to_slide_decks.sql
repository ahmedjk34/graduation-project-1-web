ALTER TABLE public.slide_decks
ADD COLUMN course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE;