-- Run this in Supabase SQL Editor to add work_status column

ALTER TABLE public.work
  ADD COLUMN IF NOT EXISTS work_status text NOT NULL DEFAULT 'completed'
  CHECK (work_status IN ('completed', 'pending', 'cancelled'));
