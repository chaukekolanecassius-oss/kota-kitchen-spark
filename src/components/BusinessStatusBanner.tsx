import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/cloudClient';
import { Clock, PartyPopper } from 'lucide-react';

type Status = 'pending' | 'needs_claim' | null;

/**
 * Shows a contextual banner for users who registered a business:
 * - "pending"      → business is under review, keep using normal account
 * - "needs_claim"  → business approved, prompt to set new credentials
 */
export const BusinessStatusBanner = () => {
  const { user, profile } = useAuth();
  const [status, setStatus] = useState<Status>(null);
  const [businessName, setBusinessName] = useState<string>('');

  useEffect(() => {
    const check = async () => {
      if (!user || !profile?.email) {
        setStatus(null);
        return;
      }

      const { data } = await supabase
        .from('vendors')
        .select('business_name, status, business_credentials_claimed')
        .ilike('email', profile.email)
        .maybeSingle();

      if (!data) {
        setStatus(null);
        return;
      }

      setBusinessName(data.business_name);
      if (data.status === 'pending') {
        setStatus('pending');
      } else if (data.status === 'approved' && !data.business_credentials_claimed) {
        setStatus('needs_claim');
      } else {
        setStatus(null);
      }
    };

    check();
  }, [user, profile?.email]);

  if (!status) return null;

  if (status === 'pending') {
    return (
      <div className="container mx-auto px-4 mt-4">
        <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-4 flex items-start gap-3">
          <Clock className="w-5 h-5 text-yellow-500 mt-0.5 shrink-0" />
          <div className="text-sm">
            <p className="font-semibold text-foreground">
              Your business <span className="text-yellow-600 dark:text-yellow-400">"{businessName}"</span> is under review.
            </p>
            <p className="text-muted-foreground mt-1">
              You can keep using your account as a normal customer in the meantime.
              We'll email you once Kota Kings SA has reviewed your application.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 mt-4">
      <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-4 flex items-start gap-3">
        <PartyPopper className="w-5 h-5 text-green-500 mt-0.5 shrink-0" />
        <div className="text-sm flex-1">
          <p className="font-semibold text-foreground">
            🎉 Your business <span className="text-green-600 dark:text-green-400">"{businessName}"</span> has been approved!
          </p>
          <p className="text-muted-foreground mt-1">
            Set new login credentials for your business account to continue.
          </p>
          <Link
            to="/business-claim"
            className="inline-block mt-3 px-4 py-2 rounded-lg bg-gradient-to-r from-kota-red to-kota-yellow text-white font-medium text-sm hover:opacity-90 transition"
          >
            Set business credentials
          </Link>
        </div>
      </div>
    </div>
  );
};
