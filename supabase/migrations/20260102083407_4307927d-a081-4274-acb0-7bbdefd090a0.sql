-- Add reply columns to contact_messages table
ALTER TABLE public.contact_messages 
ADD COLUMN reply_message text,
ADD COLUMN replied_at timestamp with time zone,
ADD COLUMN replied_by uuid REFERENCES auth.users(id);

-- Create index for faster queries on replied status
CREATE INDEX idx_contact_messages_replied ON public.contact_messages(replied_at);

-- Update RLS policy to allow vendor owners to update replies
DROP POLICY IF EXISTS "Vendor staff can update their messages" ON public.contact_messages;

CREATE POLICY "Vendor owners can update their messages" 
ON public.contact_messages 
FOR UPDATE 
USING (has_vendor_role(auth.uid(), vendor_id, 'owner') OR has_role(auth.uid(), 'admin'))
WITH CHECK (has_vendor_role(auth.uid(), vendor_id, 'owner') OR has_role(auth.uid(), 'admin'));