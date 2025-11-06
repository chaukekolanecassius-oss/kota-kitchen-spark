-- Fix Issue 1: Remove overly permissive call_logs INSERT policy
-- Edge functions with service role keys automatically bypass RLS
DROP POLICY IF EXISTS "System can insert call logs" ON call_logs;

-- Fix Issue 2: Add database constraints for order input validation
ALTER TABLE orders 
ADD CONSTRAINT customer_name_length CHECK (length(customer_name) BETWEEN 1 AND 100);

ALTER TABLE orders 
ADD CONSTRAINT customer_phone_length CHECK (length(customer_phone) BETWEEN 8 AND 20);

ALTER TABLE orders 
ADD CONSTRAINT special_notes_length CHECK (special_notes IS NULL OR length(special_notes) <= 500);

ALTER TABLE orders 
ADD CONSTRAINT delivery_address_length CHECK (delivery_address IS NULL OR length(delivery_address) <= 300);