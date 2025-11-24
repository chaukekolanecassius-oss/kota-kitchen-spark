-- Add order_number column to orders table
ALTER TABLE orders ADD COLUMN order_number INTEGER;

-- Create function to get next order number for today
CREATE OR REPLACE FUNCTION get_next_order_number()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  next_number INTEGER;
BEGIN
  -- Get the maximum order number for today
  SELECT COALESCE(MAX(order_number), 0) + 1
  INTO next_number
  FROM orders
  WHERE DATE(created_at) = CURRENT_DATE;
  
  RETURN next_number;
END;
$$;