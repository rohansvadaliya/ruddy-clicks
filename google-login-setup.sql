-- Run this in Supabase SQL Editor to add email support for Google login

ALTER TABLE public.clients
  ADD COLUMN IF NOT EXISTS email text NOT NULL DEFAULT '';
