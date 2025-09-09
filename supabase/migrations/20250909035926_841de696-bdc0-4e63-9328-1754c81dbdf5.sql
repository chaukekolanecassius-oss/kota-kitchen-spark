-- Grant admin role to the specified user
INSERT INTO public.user_roles (user_id, role)
SELECT '8aa74452-4f64-4897-809e-ea28ca7af0e6'::uuid, 'admin'::app_role
WHERE NOT EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = '8aa74452-4f64-4897-809e-ea28ca7af0e6'::uuid 
    AND role = 'admin'::app_role
);