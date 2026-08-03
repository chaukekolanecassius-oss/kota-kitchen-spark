import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/cloudClient';
import { DEMO_VENDOR_ID } from '@/hooks/useDemoStore';

interface ApprovedVendor {
  id: string;
  business_name: string;
  slug: string;
  place: string | null;
  town: string | null;
  logo_url: string | null;
  rating: number | null;
  rating_count: number | null;
  delivery_fee: number | null;
  is_load_shedding: boolean | null;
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
        .select('id, business_name, slug, place, town, logo_url, rating, rating_count, delivery_fee, is_load_shedding')
        .eq('status', 'approved')
        .order('business_name', { ascending: true });

      if (error) throw error;
      setVendors((data as ApprovedVendor[]) || []);
    } catch (error) {
      console.error('Error fetching approved vendors:', error);
    } finally {
      setLoading(false);
    }
  };

  const vendorOptions = vendors.map(vendor => {
    const isDemo = vendor.id === DEMO_VENDOR_ID;
    const demoLabel = isDemo ? ' (DEMO)' : '';
    return {
      value: vendor.id,
      label: `${vendor.business_name}${vendor.place ? ` – ${vendor.place}` : ''}${demoLabel}`,
      slug: vendor.slug,
      isDemo,
      vendor,
    };
  });


  return { vendors, vendorOptions, loading, refetch: fetchApprovedVendors };
};
