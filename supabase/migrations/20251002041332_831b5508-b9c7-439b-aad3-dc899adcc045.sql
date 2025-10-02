-- Allow users to delete their own pending orders
CREATE POLICY "Users can delete their own pending orders"
ON public.orders
FOR DELETE
USING (
  auth.uid() = user_id 
  AND status = 'pending'
);

-- Create trigger to update delivery group when orders are deleted
CREATE OR REPLACE FUNCTION public.handle_order_deletion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  group_order_count INTEGER;
BEGIN
  -- Only process if order was part of a delivery group
  IF OLD.delivery_group_id IS NOT NULL THEN
    -- Decrement the order count for the group
    UPDATE delivery_groups
    SET 
      order_count = GREATEST(0, order_count - 1),
      delivery_fee_per_person = CASE 
        WHEN order_count - 1 > 0 THEN 50.0 / (order_count - 1)
        ELSE NULL
      END,
      updated_at = now(),
      -- Reset countdown if below 3 orders
      countdown_started_at = CASE 
        WHEN order_count - 1 < 3 THEN NULL
        ELSE countdown_started_at
      END,
      countdown_ends_at = CASE 
        WHEN order_count - 1 < 3 THEN NULL
        ELSE countdown_ends_at
      END,
      -- Change status back to waiting if below 3
      status = CASE
        WHEN order_count - 1 < 3 THEN 'waiting'::delivery_group_status
        ELSE status
      END
    WHERE id = OLD.delivery_group_id;
    
    -- Get the updated count
    SELECT order_count INTO group_order_count
    FROM delivery_groups
    WHERE id = OLD.delivery_group_id;
    
    -- Delete the group if it has no orders
    IF group_order_count = 0 THEN
      DELETE FROM delivery_groups WHERE id = OLD.delivery_group_id;
    END IF;
  END IF;
  
  RETURN OLD;
END;
$$;

-- Create trigger for order deletion
DROP TRIGGER IF EXISTS on_order_deleted ON public.orders;
CREATE TRIGGER on_order_deleted
  BEFORE DELETE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_order_deletion();

-- Create function to reset/delete delivery groups for admins
CREATE OR REPLACE FUNCTION public.reset_delivery_groups()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  -- Delete all delivery groups that are not delivered
  DELETE FROM delivery_groups
  WHERE status IN ('waiting', 'active', 'closed');
  
  -- Update all orders to remove their delivery_group_id
  UPDATE orders
  SET delivery_group_id = NULL
  WHERE delivery_group_id IS NOT NULL
  AND status = 'pending';
END;
$$;