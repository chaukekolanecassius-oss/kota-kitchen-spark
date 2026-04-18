import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/cloudClient';

/**
 * Routing rules for business owners:
 * - If they own an APPROVED vendor that hasn't had its credentials claimed yet,
 *   force them to /business-claim so they set new login credentials.
 * - If credentials are claimed but the vendor profile is incomplete, force /vendor/setup.
 * - Pending vendors are NOT forced anywhere — they use the app as a normal user
 *   and see a banner explaining their business is under review.
 */
export const VendorSetupGuard = ({ children }: { children: React.ReactNode }) => {
  const { user, loading, profile, isVendorOwner, vendorProfileComplete } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [needsBusinessClaim, setNeedsBusinessClaim] = useState<boolean | null>(null);

  // Routes the vendor is allowed to stay on without being redirected
  const ALLOWED_PATHS = [
    '/vendor/setup',
    '/auth',
    '/business-pending',
    '/business-claim',
    '/verify-email',
  ];

  // Detect approved-but-not-yet-claimed business accounts (owner role may not exist yet)
  useEffect(() => {
    const check = async () => {
      if (!user || !profile?.email) {
        setNeedsBusinessClaim(false);
        return;
      }
      const { data } = await supabase
        .from('vendors')
        .select('status, business_credentials_claimed')
        .ilike('email', profile.email)
        .maybeSingle();

      setNeedsBusinessClaim(
        !!data && data.status === 'approved' && !data.business_credentials_claimed
      );
    };
    check();
  }, [user, profile?.email, location.pathname]);

  useEffect(() => {
    if (loading || !user) return;
    if (needsBusinessClaim === null) return;

    // Step 1: claim business credentials after approval
    if (needsBusinessClaim && !ALLOWED_PATHS.includes(location.pathname)) {
      navigate('/business-claim', { replace: true });
      return;
    }

    // Step 2: complete the vendor profile (only for owners whose profile is incomplete)
    if (
      !needsBusinessClaim &&
      isVendorOwner &&
      vendorProfileComplete === false &&
      !ALLOWED_PATHS.includes(location.pathname)
    ) {
      navigate('/vendor/setup', { replace: true });
    }
  }, [
    user,
    loading,
    isVendorOwner,
    vendorProfileComplete,
    needsBusinessClaim,
    location.pathname,
    navigate,
  ]);

  return <>{children}</>;
};
