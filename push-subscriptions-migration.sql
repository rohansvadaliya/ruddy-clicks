CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  user_role text NOT NULL CHECK (user_role IN ('admin', 'client')),
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role_all" ON public.push_subscriptions USING (true) WITH CHECK (true);
CREATE INDEX IF NOT EXISTS push_subs_user_id_idx ON public.push_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS push_subs_role_idx ON public.push_subscriptions(user_role);
