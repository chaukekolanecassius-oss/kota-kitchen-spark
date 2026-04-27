CREATE OR REPLACE FUNCTION public.can_manage_vendor_image_path(_name text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, storage
AS $$
DECLARE
  folder_parts text[];
  first_folder text;
  vendor_uuid uuid;
BEGIN
  folder_parts := storage.foldername(_name);
  first_folder := folder_parts[1];

  IF first_folder IS NULL THEN
    RETURN false;
  END IF;

  BEGIN
    vendor_uuid := first_folder::uuid;
  EXCEPTION WHEN invalid_text_representation THEN
    RETURN false;
  END;

  RETURN public.is_vendor_staff(auth.uid(), vendor_uuid) OR public.has_role(auth.uid(), 'admin'::public.app_role);
END;
$$;

CREATE POLICY "Vendor staff can upload their own vendor images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'vendor-images'
  AND public.can_manage_vendor_image_path(name)
);

CREATE POLICY "Vendor staff can update their own vendor images"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'vendor-images'
  AND public.can_manage_vendor_image_path(name)
)
WITH CHECK (
  bucket_id = 'vendor-images'
  AND public.can_manage_vendor_image_path(name)
);

CREATE POLICY "Vendor staff can delete their own vendor images"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'vendor-images'
  AND public.can_manage_vendor_image_path(name)
);