-- Update user role to admin for chaukekolanecassius@gmail.com
UPDATE user_roles 
SET role = 'admin'::app_role 
WHERE user_id = (
  SELECT user_id 
  FROM profiles 
  WHERE email = 'chaukekolanecassius@gmail.com'
);