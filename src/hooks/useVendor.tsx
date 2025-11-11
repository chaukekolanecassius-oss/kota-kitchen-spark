import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/cloudClient";

export interface Vendor {
  id: string;
  business_name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  banner_url: string | null;
  status: string;
  location: string | null;
  phone: string | null;
  email: string | null;
  operating_hours: any;
}

export const useVendors = () => {
  return useQuery({
    queryKey: ["vendors"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vendors")
        .select("*")
        .eq("status", "active")
        .order("business_name");

      if (error) throw error;
      return data as Vendor[];
    },
  });
};

export const useVendor = (slug: string) => {
  return useQuery({
    queryKey: ["vendor", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vendors")
        .select("*")
        .eq("slug", slug)
        .eq("status", "active")
        .single();

      if (error) throw error;
      return data as Vendor;
    },
    enabled: !!slug,
  });
};
