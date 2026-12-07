-- Run this in Supabase SQL Editor to add multi-admin support

CREATE TABLE IF NOT EXISTS public.admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  name text NOT NULL DEFAULT '',
  mobile text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- Insert the two super admin users
INSERT INTO public.admin_users (email, name, mobile) VALUES
  ('vadaliyaumang425@gmail.com', 'Umang Vadaliya', ''),
  ('rsvadaliya54@gmail.com', 'RS Vadaliya', '')
ON CONFLICT (email) DO NOTHING;
