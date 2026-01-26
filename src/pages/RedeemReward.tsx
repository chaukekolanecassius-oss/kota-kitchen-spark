import { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/cloudClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { toast } from 'sonner';
import { 
  Loader2, 
  Gift, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Ticket,
  Store,
  Clock,
  User,
  ShieldCheck,
  Sparkles,
  PartyPopper,
  ScanLine
} from 'lucide-react';
import { format } from 'date-fns';

interface Vendor {
  id: string;
  business_name: string;
}

interface ValidatedReward {
  valid: boolean;
  error?: string;
  reward_code_id?: string;
  reward_type?: string;
  reward_type_label?: string;
  reward_value?: string;
  description?: string;
  customer_email_masked?: string;
  expires_at?: string;
  store_name?: string;
}

const RedeemReward = () => {
  const { user, isAdmin, vendorIds, loading: authLoading } = useAuth();
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [selectedVendor, setSelectedVendor] = useState<string>('');
  const [rewardCode, setRewardCode] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [validating, setValidating] = useState(false);
  const [redeeming, setRedeeming] = useState(false);
  const [validatedReward, setValidatedReward] = useState<ValidatedReward | null>(null);
  const [redeemed, setRedeemed] = useState(false);
  const [deviceFingerprint, setDeviceFingerprint] = useState<string>('');

  useEffect(() => {
    // Generate a simple device fingerprint
    const fp = [
      navigator.userAgent,
      navigator.language,
      screen.width + 'x' + screen.height,
      new Date().getTimezoneOffset(),
    ].join('|');
    setDeviceFingerprint(btoa(fp).substring(0, 32));
  }, []);

  useEffect(() => {
    if (user && (isAdmin || vendorIds.length > 0)) {
      fetchVendors();
    }
  }, [user, isAdmin, vendorIds]);

  // Only vendor staff and admins can access this page
  const canAccessPage = isAdmin || vendorIds.length > 0;

  if (!authLoading && (!user || !canAccessPage)) {
    return <Navigate to="/auth" replace />;
  }

  const fetchVendors = async () => {
    try {
      setLoading(true);
      
      let query = supabase
        .from('vendors')
        .select('id, business_name')
        .eq('status', 'approved');

      // If not admin, only show vendors they have access to
      if (!isAdmin && vendorIds.length > 0) {
        query = query.in('id', vendorIds);
      }

      const { data } = await query.order('business_name');
      setVendors(data || []);
      
      // Auto-select if only one vendor
      if (data?.length === 1) {
        setSelectedVendor(data[0].id);
      }
    } catch (error) {
      console.error('Error fetching vendors:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleValidateCode = async () => {
    if (!rewardCode.trim()) {
      toast.error('Please enter a reward code');
      return;
    }

    if (!selectedVendor) {
      toast.error('Please select your store');
      return;
    }

    try {
      setValidating(true);
      setValidatedReward(null);
      setRedeemed(false);

      const response = await supabase.functions.invoke('validate-reward-code', {
        body: {
          code: rewardCode.trim(),
          vendor_id: selectedVendor,
        },
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      setValidatedReward(response.data);

      if (!response.data.valid) {
        // Clear the code input on invalid
        setRewardCode('');
      }
    } catch (error: any) {
      console.error('Error validating code:', error);
      toast.error(error.message || 'Failed to validate code');
      setValidatedReward({ valid: false, error: 'An error occurred. Please try again.' });
    } finally {
      setValidating(false);
    }
  };

  const handleRedeemCode = async () => {
    if (!validatedReward?.valid || !validatedReward.reward_code_id) {
      toast.error('Please validate the code first');
      return;
    }

    try {
      setRedeeming(true);

      const response = await supabase.functions.invoke('redeem-reward-code', {
        body: {
          reward_code_id: validatedReward.reward_code_id,
          vendor_id: selectedVendor,
          device_fingerprint: deviceFingerprint,
        },
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      setRedeemed(true);
      toast.success('🎉 Reward redeemed successfully!');
      
      // Clear form after successful redemption
      setTimeout(() => {
        setRewardCode('');
        setValidatedReward(null);
        setRedeemed(false);
      }, 8000);
    } catch (error: any) {
      console.error('Error redeeming code:', error);
      toast.error(error.message || 'Failed to redeem code');
    } finally {
      setRedeeming(false);
    }
  };

  const resetForm = () => {
    setRewardCode('');
    setValidatedReward(null);
    setRedeemed(false);
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <div className="container mx-auto px-4 py-6 md:py-8 max-w-xl">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-primary to-accent shadow-xl shadow-primary/25 mb-4">
            <Ticket className="h-10 w-10 text-white" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
            Redeem Reward
          </h1>
          <p className="text-muted-foreground mt-2">
            Scan or enter a customer's reward code to verify and redeem
          </p>
        </div>

        {/* Store Selection */}
        <Card className="mb-6 border-2 border-muted">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Store className="h-5 w-5 text-primary" />
              Select Your Store
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={selectedVendor} onValueChange={setSelectedVendor}>
              <SelectTrigger className="h-12">
                <SelectValue placeholder="Choose your store location" />
              </SelectTrigger>
              <SelectContent>
                {vendors.map((vendor) => (
                  <SelectItem key={vendor.id} value={vendor.id}>
                    {vendor.business_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* Code Entry */}
        <Card className="mb-6 border-2 border-primary/20 shadow-lg shadow-primary/5">
          <CardHeader className="bg-gradient-to-r from-primary/10 to-accent/10 border-b pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <ScanLine className="h-5 w-5 text-primary" />
              Enter Reward Code
            </CardTitle>
            <CardDescription>
              Enter the code exactly as shown on the customer's reward email
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="code">Reward Code</Label>
              <Input
                id="code"
                placeholder="KOTAKINGS-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX"
                value={rewardCode}
                onChange={(e) => {
                  setRewardCode(e.target.value.toUpperCase());
                  setValidatedReward(null);
                }}
                className="font-mono text-sm h-14 text-center tracking-wide"
                disabled={validating || redeeming || redeemed}
              />
            </div>

            <Button
              onClick={handleValidateCode}
              disabled={!selectedVendor || !rewardCode.trim() || validating || redeemed}
              className="w-full h-12 bg-gradient-to-r from-primary to-accent hover:opacity-90"
              size="lg"
            >
              {validating ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Validating Code...
                </>
              ) : (
                <>
                  <ShieldCheck className="mr-2 h-5 w-5" />
                  Validate Code
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Validation Result - Valid */}
        {validatedReward && validatedReward.valid && !redeemed && (
          <Card className="mb-6 border-2 border-emerald-500 shadow-lg shadow-emerald-500/10 overflow-hidden animate-in slide-in-from-bottom-4">
            <div className="bg-gradient-to-r from-emerald-500 to-green-500 p-4">
              <div className="flex items-center gap-3 text-white">
                <CheckCircle2 className="h-8 w-8" />
                <div>
                  <h3 className="font-bold text-lg">Valid Reward!</h3>
                  <p className="text-sm opacity-90">Ready to be redeemed</p>
                </div>
              </div>
            </div>
            <CardContent className="pt-6 space-y-4">
              {/* Reward Display */}
              <div className="bg-gradient-to-br from-primary/10 to-accent/10 rounded-xl p-6 text-center border border-primary/20">
                <div className="text-sm text-muted-foreground uppercase tracking-wide mb-2">Customer Reward</div>
                <Badge className="bg-primary text-primary-foreground text-2xl px-6 py-3 font-bold">
                  {validatedReward.reward_type_label}
                </Badge>
                <p className="mt-4 text-sm text-muted-foreground">{validatedReward.description}</p>
              </div>

              {/* Details */}
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <span className="text-muted-foreground flex items-center gap-2">
                    <User className="h-4 w-4" /> Customer
                  </span>
                  <span className="font-mono font-medium">{validatedReward.customer_email_masked}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <span className="text-muted-foreground flex items-center gap-2">
                    <Clock className="h-4 w-4" /> Valid Until
                  </span>
                  <span className="font-medium">{format(new Date(validatedReward.expires_at!), 'dd MMMM yyyy')}</span>
                </div>
              </div>

              <Alert className="border-amber-500/50 bg-amber-500/10">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                <AlertTitle className="text-amber-600">Confirm with Customer</AlertTitle>
                <AlertDescription className="text-amber-600/80">
                  Verify the customer's identity matches the email shown before confirming.
                </AlertDescription>
              </Alert>

              <div className="flex gap-3 pt-2">
                <Button
                  variant="outline"
                  onClick={resetForm}
                  className="flex-1 h-12"
                  disabled={redeeming}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleRedeemCode}
                  disabled={redeeming}
                  className="flex-1 h-12 bg-gradient-to-r from-emerald-500 to-green-500 hover:opacity-90"
                >
                  {redeeming ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Redeeming...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="mr-2 h-5 w-5" />
                      Confirm Redemption
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Validation Result - Invalid */}
        {validatedReward && !validatedReward.valid && (
          <Card className="mb-6 border-2 border-destructive shadow-lg shadow-destructive/10 animate-in slide-in-from-bottom-4">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4 text-destructive">
                <div className="p-3 rounded-full bg-destructive/10">
                  <XCircle className="h-8 w-8" />
                </div>
                <div>
                  <h3 className="font-bold text-lg">Invalid Code</h3>
                  <p className="text-sm opacity-80">{validatedReward.error}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Success State */}
        {redeemed && (
          <Card className="mb-6 border-2 border-primary bg-gradient-to-br from-primary/10 to-accent/10 animate-in zoom-in-95">
            <CardContent className="pt-8 pb-8">
              <div className="text-center space-y-4">
                <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-primary to-accent shadow-xl shadow-primary/25">
                  <PartyPopper className="h-10 w-10 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-2xl text-primary mb-2">Reward Redeemed!</h3>
                  <p className="text-muted-foreground">
                    Please provide the customer with their reward
                  </p>
                </div>
                <div className="py-4">
                  <Badge className="bg-primary text-primary-foreground text-xl px-8 py-3 font-bold">
                    {validatedReward?.reward_type_label}
                  </Badge>
                </div>
                <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                  <Sparkles className="h-4 w-4" />
                  Form will reset automatically
                </div>
                <Button onClick={resetForm} variant="outline" className="mt-4">
                  Redeem Another Code
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default RedeemReward;
