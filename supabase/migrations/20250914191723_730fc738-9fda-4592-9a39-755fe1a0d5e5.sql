-- Give admin role to the current user
UPDATE public.user_roles 
SET role = 'admin' 
WHERE user_id = '8bfaed65-9d5b-4752-a25c-0e49eac7c227';