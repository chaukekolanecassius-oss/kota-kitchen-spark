-- Update handle_new_user function to also check for vendor ownership
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  vendor_record RECORD;
BEGIN
  -- Insert profile
  INSERT INTO public.profiles (user_id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name'
  );
  
  -- Insert default user role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user')
  ON CONFLICT (user_id, role) DO NOTHING;
  
  -- Check if this email is registered as a vendor owner and link them
  FOR vendor_record IN 
    SELECT id FROM public.vendors 
    WHERE LOWER(email) = LOWER(NEW.email)
  LOOP
    INSERT INTO public.vendor_roles (user_id, vendor_id, role)
    VALUES (NEW.id, vendor_record.id, 'owner')
    ON CONFLICT DO NOTHING;
  END LOOP;
  
  RETURN NEW;
END;
$$;