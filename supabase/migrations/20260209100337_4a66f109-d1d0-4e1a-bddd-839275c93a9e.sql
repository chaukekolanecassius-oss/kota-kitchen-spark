-- Add child_order_info column to orders table
ALTER TABLE orders 
ADD COLUMN child_order_info JSONB DEFAULT NULL;

COMMENT ON COLUMN orders.child_order_info IS 
  'Stores school child order details: school_name, child_name, grade, class_name, teacher_name, collect_time';