-- Create push_subscriptions table for push notification management
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, endpoint)
);

-- Enable RLS
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can manage their own subscriptions"
  ON public.push_subscriptions
  FOR ALL
  USING (auth.uid() = user_id);

-- Create delivery_groups table
CREATE TABLE IF NOT EXISTS public.delivery_groups (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'active', 'closed', 'delivered')),
  order_count INTEGER NOT NULL DEFAULT 0,
  delivery_fee_per_person DECIMAL(10,2) NOT NULL DEFAULT 15.00,
  countdown_started_at TIMESTAMP WITH TIME ZONE,
  countdown_ends_at TIMESTAMP WITH TIME ZONE,
  closed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.delivery_groups ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Everyone can view delivery groups"
  ON public.delivery_groups
  FOR SELECT
  USING (true);

-- Add delivery_group_id to orders
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS delivery_group_id UUID REFERENCES public.delivery_groups(id) ON DELETE SET NULL;

-- Create functions for delivery groups
CREATE OR REPLACE FUNCTION public.get_or_create_delivery_group()
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_group_id UUID;
BEGIN
  -- Get active or waiting group
  SELECT id INTO v_group_id
  FROM delivery_groups
  WHERE status IN ('waiting', 'active')
  ORDER BY created_at DESC
  LIMIT 1;
  
  -- If no group exists, create one
  IF v_group_id IS NULL THEN
    INSERT INTO delivery_groups (status)
    VALUES ('waiting')
    RETURNING id INTO v_group_id;
  END IF;
  
  RETURN v_group_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.close_expired_delivery_groups()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE delivery_groups
  SET status = 'closed',
      closed_at = now()
  WHERE status = 'active'
    AND countdown_ends_at <= now();
END;
$$;

CREATE OR REPLACE FUNCTION public.reset_delivery_groups()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only admins should call this
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only admins can reset delivery groups';
  END IF;
  
  DELETE FROM delivery_groups WHERE status IN ('closed', 'delivered');
END;
$$;