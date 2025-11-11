import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/cloudClient";

export interface MenuItem {
  id: string;
  vendor_id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  category: string;
  is_available: boolean;
  preparation_time: number | null;
}

export const useMenuItems = (vendorId?: string) => {
  return useQuery({
    queryKey: ["menu-items", vendorId],
    queryFn: async () => {
      let query = supabase
        .from("menu_items")
        .select("*")
        .eq("is_available", true)
        .order("category")
        .order("name");

      if (vendorId) {
        query = query.eq("vendor_id", vendorId);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as MenuItem[];
    },
    enabled: !!vendorId,
  });
};
