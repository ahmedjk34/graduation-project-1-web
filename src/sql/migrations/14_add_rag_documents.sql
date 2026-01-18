CREATE TABLE IF NOT EXISTS public.rag_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    filename TEXT NOT NULL,
    file_type TEXT NOT NULL,
    attachment_url TEXT,
    total_pages INTEGER,
    total_chunks INTEGER,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    metadata JSONB
);

CREATE INDEX IF NOT EXISTS idx_rag_documents_uploaded_by ON public.rag_documents(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_rag_documents_uploaded_at ON public.rag_documents(uploaded_at DESC);
