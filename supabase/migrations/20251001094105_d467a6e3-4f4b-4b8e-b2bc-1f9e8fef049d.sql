-- Create delivery group status enum
CREATE TYPE delivery_group_status AS ENUM ('waiting', 'active', 'closed', 'delivered');

-- Create delivery_groups table
CREATE TABLE public.delivery_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  status delivery_group_status NOT NULL DEFAULT 'waiting',
  order_count INTEGER NOT NULL DEFAULT 0,
  delivery_fee_per_person NUMERIC(10,2),
  countdown_started_at TIMESTAMP WITH TIME ZONE,
  countdown_ends_at TIMESTAMP WITH TIME ZONE,
  closed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.delivery_groups ENABLE ROW LEVEL SECURITY;

-- RLS Policies for delivery_groups
CREATE POLICY "Anyone can view delivery groups"
  ON public.delivery_groups
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "System can manage delivery groups"
  ON public.delivery_groups
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Add delivery_group_id to orders table
ALTER TABLE public.orders 
  ADD COLUMN delivery_group_id UUID REFERENCES public.delivery_groups(id) ON DELETE SET NULL;

-- Function to update group order count and manage status
CREATE OR REPLACE FUNCTION update_delivery_group()
RETURNS TRIGGER AS $$
DECLARE
  current_count INTEGER;
  group_status delivery_group_status;
BEGIN
  -- Get current order count for the group
  SELECT order_count, status INTO current_count, group_status
  FROM delivery_groups
  WHERE id = NEW.delivery_group_id;

  -- Increment order count
  current_count := current_count + 1;

  -- Update the group
  UPDATE delivery_groups
  SET 
    order_count = current_count,
    delivery_fee_per_person = 50.0 / current_count,
    updated_at = now(),
    -- Start countdown when 3rd order is placed
    countdown_started_at = CASE 
      WHEN current_count = 3 AND countdown_started_at IS NULL 
      THEN now() 
      ELSE countdown_started_at 
    END,
    countdown_ends_at = CASE 
      WHEN current_count = 3 AND countdown_ends_at IS NULL 
      THEN now() + INTERVAL '15 minutes'
      ELSE countdown_ends_at 
    END,
    -- Change status to active when countdown starts
    status = CASE
      WHEN current_count = 3 AND status = 'waiting' THEN 'active'::delivery_group_status
      WHEN current_count = 6 THEN 'closed'::delivery_group_status
      ELSE status
    END,
    -- Close group when 6 orders reached
    closed_at = CASE
      WHEN current_count = 6 AND closed_at IS NULL THEN now()
      ELSE closed_at
    END
  WHERE id = NEW.delivery_group_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger to update group when order is inserted
CREATE TRIGGER on_order_inserted
  AFTER INSERT ON public.orders
  FOR EACH ROW
  WHEN (NEW.delivery_group_id IS NOT NULL AND NEW.delivery_option = 'delivery')
  EXECUTE FUNCTION update_delivery_group();

-- Function to get or create active delivery group
CREATE OR REPLACE FUNCTION get_or_create_delivery_group()
RETURNS UUID AS $$
DECLARE
  group_id UUID;
BEGIN
  -- Try to find an active or waiting group that's not full
  SELECT id INTO group_id
  FROM delivery_groups
  WHERE status IN ('waiting', 'active')
    AND order_count < 6
    AND (countdown_ends_at IS NULL OR countdown_ends_at > now())
  ORDER BY created_at ASC
  LIMIT 1;

  -- If no group found, create a new one
  IF group_id IS NULL THEN
    INSERT INTO delivery_groups (status, order_count)
    VALUES ('waiting', 0)
    RETURNING id INTO group_id;
  END IF;

  RETURN group_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Function to close expired groups (can be called by cron or manually)
CREATE OR REPLACE FUNCTION close_expired_delivery_groups()
RETURNS void AS $$
BEGIN
  UPDATE delivery_groups
  SET 
    status = 'closed',
    closed_at = now(),
    updated_at = now()
  WHERE status = 'active'
    AND countdown_ends_at IS NOT NULL
    AND countdown_ends_at <= now()
    AND closed_at IS NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Add trigger for updated_at on delivery_groups
CREATE TRIGGER update_delivery_groups_updated_at
  BEFORE UPDATE ON public.delivery_groups
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Enable realtime for delivery_groups
ALTER PUBLICATION supabase_realtime ADD TABLE public.delivery_groups;