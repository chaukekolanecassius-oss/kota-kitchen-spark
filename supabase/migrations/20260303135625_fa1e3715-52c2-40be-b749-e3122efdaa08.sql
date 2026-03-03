
-- Create app_settings table for maintenance mode
CREATE TABLE public.app_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  maintenance_mode boolean NOT NULL DEFAULT false,
  maintenance_message text DEFAULT 'We are currently updating the app. Please check back shortly.',
  updated_at timestamptz DEFAULT now()
);

-- Insert the single settings row
INSERT INTO public.app_settings (maintenance_mode) VALUES (false);

-- RLS: anyone can read, only admins can update
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read app settings"
ON public.app_settings FOR SELECT TO anon, authenticated
USING (true);

CREATE POLICY "Admins can update app settings"
ON public.app_settings FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));
