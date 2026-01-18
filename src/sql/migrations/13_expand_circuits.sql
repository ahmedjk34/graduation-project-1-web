-- Migration 14: Expand circuits table with additional fields
BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'circuit_status') THEN
    CREATE TYPE public.circuit_status AS ENUM ('public', 'draft');
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'circuit_type') THEN
    CREATE TYPE public.circuit_type AS ENUM ('digital', 'electrical');
  END IF;
END
$$;

ALTER TABLE public.circuits
  ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS name TEXT,
  ADD COLUMN IF NOT EXISTS circuit_data JSONB,
  ADD COLUMN IF NOT EXISTS status public.circuit_status NOT NULL DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS type public.circuit_type NOT NULL DEFAULT 'digital';
  ADD COLUMN IF NOT EXISTS template_id UUID REFERENCES public.circuit_templates(id) ON DELETE SET NULL;


ALTER TABLE public.circuit_templates
  ADD COLUMN IF NOT EXISTS type public.circuit_type NOT NULL DEFAULT 'digital',
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

UPDATE public.circuits
SET
  created_by   = COALESCE(created_by, (SELECT id FROM public.profiles LIMIT 1)),
  name         = COALESCE(name, 'Untitled'),
  circuit_data = COALESCE(circuit_data, '{}'::jsonb)
WHERE created_by IS NULL OR name IS NULL OR circuit_data IS NULL;

ALTER TABLE public.circuits
  ALTER COLUMN created_by SET NOT NULL,
  ALTER COLUMN name SET NOT NULL,
  ALTER COLUMN circuit_data SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_circuits_course      ON public.circuits(course_id);
CREATE INDEX IF NOT EXISTS idx_circuits_created_by  ON public.circuits(created_by);
CREATE INDEX IF NOT EXISTS idx_circuits_status      ON public.circuits(status);
CREATE INDEX IF NOT EXISTS idx_circuits_created_at  ON public.circuits(created_at DESC);

DROP TRIGGER IF EXISTS set_updated_at_circuits ON public.circuits;
DROP TRIGGER IF EXISTS set_updated_at_circuit_templates ON public.circuit_templates;

CREATE TRIGGER set_updated_at_circuits
BEFORE UPDATE ON public.circuits
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_updated_at_circuit_templates
BEFORE UPDATE ON public.circuit_templates
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

COMMIT;
