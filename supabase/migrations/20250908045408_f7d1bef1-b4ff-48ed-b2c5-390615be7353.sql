-- Fix admin role assignment
INSERT INTO user_roles (user_id, role) 
SELECT user_id, 'admin'::app_role 
FROM profiles 
WHERE email = 'chaukekolanecassius@gmail.com'
ON CONFLICT (user_id, role) DO NOTHING;