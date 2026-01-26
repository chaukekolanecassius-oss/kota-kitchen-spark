-- Add is_top_customer flag to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS is_top_customer boolean DEFAULT false;

-- Add column for tracking when they became a top customer
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS top_customer_since timestamp with time zone;

-- Create a function to count user orders and update top customer status
CREATE OR REPLACE FUNCTION public.update_top_customer_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  order_count INTEGER;
BEGIN
  -- Count orders for this user (all orders, any status)
  SELECT COUNT(*) INTO order_count
  FROM public.orders
  WHERE user_id = NEW.user_id;
  
  -- If they have more than 6 orders and are not already a top customer, update them
  IF order_count > 6 THEN
    UPDATE public.profiles
    SET 
      is_top_customer = true,
      top_customer_since = COALESCE(top_customer_since, now())
    WHERE user_id = NEW.user_id
    AND is_top_customer = false;
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Create trigger to check after each new order
DROP TRIGGER IF EXISTS check_top_customer_on_order ON public.orders;
CREATE TRIGGER check_top_customer_on_order
  AFTER INSERT ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.update_top_customer_status();

-- Update existing users who already have 6+ orders
WITH top_customers AS (
  SELECT 
    user_id,
    (SELECT created_at FROM public.orders o2 WHERE o2.user_id = o.user_id ORDER BY created_at OFFSET 6 LIMIT 1) as seventh_order_date
  FROM public.orders o
  GROUP BY user_id
  HAVING COUNT(*) > 6
)
UPDATE public.profiles p
SET 
  is_top_customer = true,
  top_customer_since = COALESCE(tc.seventh_order_date, now())
FROM top_customers tc
WHERE p.user_id = tc.user_id
AND p.is_top_customer = false;