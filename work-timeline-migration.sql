-- Run this in Supabase SQL Editor
CREATE TABLE IF NOT EXISTS public.work_timeline (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  work_id uuid NOT NULL REFERENCES public.work(id) ON DELETE CASCADE,
  event_title text NOT NULL,
  description text NOT NULL DEFAULT '',
  event_date date,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.work_timeline ENABLE ROW LEVEL SECURITY;

CREATE POLICY "service_role_all" ON public.work_timeline
  USING (true)
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS work_timeline_work_id_idx ON public.work_timeline(work_id);
