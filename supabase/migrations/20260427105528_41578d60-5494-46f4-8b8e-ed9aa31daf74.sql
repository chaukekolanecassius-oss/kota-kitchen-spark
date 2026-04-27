REVOKE ALL ON FUNCTION public.can_manage_vendor_image_path(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_manage_vendor_image_path(text) FROM anon;
GRANT EXECUTE ON FUNCTION public.can_manage_vendor_image_path(text) TO authenticated;