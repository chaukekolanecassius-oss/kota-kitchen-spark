import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/cloudClient';

interface ApprovedVendor {
  id: string;
  business_name: string;
  slug: string;
  place: string | null;
}

export const useApprovedVendors = () => {
  const [vendors, setVendors] = useState<ApprovedVendor[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchApprovedVendors();
  }, []);

  const fetchApprovedVendors = async () => {
    try {
      const { data, error } = await supabase
        .from('vendors')
        .select('id, business_name, slug, place')
        .eq('status', 'approved')
        .order('business_name', { ascending: true });

      if (error) throw error;
      setVendors(data || []);
    } catch (error) {
      console.error('Error fetching approved vendors:', error);
    } finally {
      setLoading(false);
    }
  };

  const vendorOptions = vendors.map(vendor => ({
    value: vendor.id,
    label: `${vendor.business_name}${vendor.place ? ` – ${vendor.place}` : ''}`,
    slug: vendor.slug,
  }));

  return { vendors, vendorOptions, loading, refetch: fetchApprovedVendors };
};
