-- Set chaukekolanecassius@gmail.com as admin
DO $$
DECLARE
  v_user_id uuid;
BEGIN
  -- Get the user_id from profiles table
  SELECT user_id INTO v_user_id
  FROM public.profiles
  WHERE email = 'chaukekolanecassius@gmail.com';
  
  -- Insert admin role if user exists
  IF v_user_id IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_user_id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
END $$;