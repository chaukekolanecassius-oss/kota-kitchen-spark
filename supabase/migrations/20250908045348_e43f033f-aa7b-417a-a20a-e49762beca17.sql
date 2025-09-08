-- Fix admin role assignment
INSERT INTO user_roles (user_id, role) 
SELECT user_id, 'admin'::app_role 
FROM profiles 
WHERE email = 'chaukekolanecassius@gmail.com'
ON CONFLICT (user_id, role) DO NOTHING;

-- Check and fix orders table constraint
-- First, let's see what the current constraint allows
SELECT conname, consrc 
FROM pg_constraint 
WHERE conrelid = 'orders'::regclass 
AND conname LIKE '%delivery_option%';