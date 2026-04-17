import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

/**
 * Forces approved vendor owners with an incomplete profile to the
 * /vendor/setup page so they can register their store details themselves.
 */
export const VendorSetupGuard = ({ children }: { children: React.ReactNode }) => {
  const { user, loading, isVendorOwner, vendorProfileComplete } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Routes the vendor is allowed to stay on without being forced to setup
  const ALLOWED_PATHS = ['/vendor/setup', '/auth', '/business-pending', '/verify-email'];

  useEffect(() => {
    if (loading || !user) return;
    if (!isVendorOwner) return;
    if (vendorProfileComplete !== false) return; // null = still loading, true = done

    if (!ALLOWED_PATHS.includes(location.pathname)) {
      navigate('/vendor/setup', { replace: true });
    }
  }, [user, loading, isVendorOwner, vendorProfileComplete, location.pathname, navigate]);

  return <>{children}</>;
};
