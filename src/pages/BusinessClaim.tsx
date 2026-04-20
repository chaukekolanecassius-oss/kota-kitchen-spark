import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/cloudClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';
import {
  PasswordStrengthIndicator,
  getPasswordStrength,
} from '@/components/ui/password-strength-indicator';
import { Loader2, Mail, Lock, PartyPopper } from 'lucide-react';
import { toast } from 'sonner';

/**
 * Shown to a vendor owner ONCE after their business is approved.
 * They must set new login credentials (email + password) for their
 * business account before they can access the vendor setup flow.
 */
const BusinessClaim = () => {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading, refreshAuth } = useAuth();

  const [businessName, setBusinessName] = useState<string>('');
  const [vendorId, setVendorId] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Resolve which approved vendor belongs to this user
  useEffect(() => {
    const run = async () => {
      if (authLoading) return;
      if (!user || !profile?.email) {
        navigate('/auth');
        return;
      }

      const { data, error } = await supabase
        .from('vendors')
        .select('id, business_name, status, business_credentials_claimed')
        .ilike('email', profile.email)
        .maybeSingle();

      if (error || !data) {
        toast.error("We couldn't find your business. Please contact support.");
        navigate('/');
        return;
      }

      if (data.status !== 'approved') {
        // Still pending — go home, banner will explain.
        navigate('/');
        return;
      }

      if (data.business_credentials_claimed) {
        // Already claimed — go to the next step.
        navigate('/vendor/setup');
        return;
      }

      setBusinessName(data.business_name);
      setVendorId(data.id);
      setNewEmail(profile.email);
      setChecking(false);
    };
    run();
  }, [authLoading, user, profile, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendorId) return;

    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    if (getPasswordStrength(newPassword) === 'weak') {
      toast.error('Please choose a stronger password.');
      return;
    }
    if (!newEmail.trim()) {
      toast.error('Please enter an email address.');
      return;
    }

    setSubmitting(true);
    try {
      const normalizedEmail = newEmail.trim().toLowerCase();
      const emailChanged =
        normalizedEmail !== (profile?.email || '').toLowerCase();

      // Update auth user (email + password)
      const { error: updateError } = await supabase.auth.updateUser({
        email: normalizedEmail,
        password: newPassword,
      });
      if (updateError) {
        toast.error(updateError.message);
        setSubmitting(false);
        return;
      }

      // Mirror new email into the profile record (only if changed)
      if (emailChanged && user) {
        await supabase
          .from('profiles')
          .update({ email: normalizedEmail })
          .eq('user_id', user.id);
      }

      // Mark the business credentials as claimed + link owner_id
      const { error: claimError } = await supabase
        .from('vendors')
        .update({
          business_credentials_claimed: true,
          owner_id: user!.id,
        })
        .eq('id', vendorId);

      if (claimError) {
        console.error('Failed to mark credentials as claimed:', claimError);
        toast.error('Could not finalise setup. Please try again.');
        setSubmitting(false);
        return;
      }

      // Ensure the user has the 'owner' vendor_role so the setup guard
      // recognises them and the VendorProfileSetup page lets them in.
      const { error: roleError } = await supabase
        .from('vendor_roles')
        .insert({ user_id: user!.id, vendor_id: vendorId, role: 'owner' });

      // Ignore duplicate-key errors (role might already exist)
      if (roleError && !roleError.message?.toLowerCase().includes('duplicate')) {
        console.error('Failed to assign owner role:', roleError);
      }

      if (emailChanged) {
        toast.success(
          "Credentials updated. Check your new email to confirm the change, then continue."
        );
      } else {
        toast.success('Business credentials saved.');
      }

      await refreshAuth?.();
      navigate('/vendor/setup');
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-auth-gradient">
        <Loader2 className="h-8 w-8 animate-spin text-white" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-auth-gradient relative overflow-hidden">
      <div className="absolute inset-0 bg-black/20" />
      <div className="relative z-10 w-full max-w-md mx-4">
        <div className="backdrop-blur-glass bg-glass-gradient border border-white/20 rounded-3xl p-8 shadow-glass">
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center">
              <PartyPopper className="w-10 h-10 text-white" />
            </div>
          </div>

          <h1 className="text-2xl font-bold text-white text-center mb-2">
            Your business is approved!
          </h1>
          <p className="text-white/80 text-sm text-center mb-6">
            <strong>{businessName}</strong> is ready to go live. To keep your
            business account secure, please set new login credentials below.
            You'll use these from now on to manage your store.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="newEmail" className="text-white/90 text-sm">
                Business email
              </Label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-white/70 w-5 h-5" />
                <Input
                  id="newEmail"
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  required
                  disabled={submitting}
                  className="bg-white/10 border-white/20 text-white placeholder:text-white/50 pl-12 h-12 rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="newPassword" className="text-white/90 text-sm">
                New password
              </Label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-white/70 w-5 h-5 z-10" />
                <PasswordInput
                  id="newPassword"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password"
                  required
                  minLength={6}
                  disabled={submitting}
                  className="bg-white/10 border-white/20 text-white placeholder:text-white/50 pl-12 pr-12 h-12 rounded-xl"
                  iconClassName="text-white/70 hover:text-white"
                />
              </div>
              <PasswordStrengthIndicator password={newPassword} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword" className="text-white/90 text-sm">
                Confirm new password
              </Label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-white/70 w-5 h-5 z-10" />
                <PasswordInput
                  id="confirmPassword"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  required
                  minLength={6}
                  disabled={submitting}
                  className="bg-white/10 border-white/20 text-white placeholder:text-white/50 pl-12 pr-12 h-12 rounded-xl"
                  iconClassName="text-white/70 hover:text-white"
                />
              </div>
              {confirmPassword && (
                <p
                  className={`text-xs font-medium ${
                    newPassword === confirmPassword
                      ? 'text-green-400'
                      : 'text-destructive'
                  }`}
                >
                  {newPassword === confirmPassword
                    ? '✓ Passwords match'
                    : '✗ Passwords do not match'}
                </p>
              )}
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="w-full h-12 bg-button-gradient hover:shadow-glow border-0 text-white font-medium rounded-xl"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save & Continue'
              )}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default BusinessClaim;
