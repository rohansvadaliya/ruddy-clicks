-- Run this in Supabase SQL Editor
CREATE TABLE IF NOT EXISTS public.work_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  work_id uuid NOT NULL REFERENCES public.work(id) ON DELETE CASCADE,
  note text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.work_notes ENABLE ROW LEVEL SECURITY;

-- Allow service role (used by API routes) full access
CREATE POLICY "service_role_all" ON public.work_notes
  USING (true)
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS work_notes_work_id_idx ON public.work_notes(work_id);
