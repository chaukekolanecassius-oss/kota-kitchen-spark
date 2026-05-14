import { useState, useEffect } from 'react';
import { Navigate, Link } from 'react-router-dom';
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
  Sparkles,
  ArrowLeft,
  ShieldCheck,
  PartyPopper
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
      toast.success('Reward redeemed successfully!');
      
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
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-muted/50 to-background">
        <div className="text-center space-y-4">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin mx-auto"></div>
            <Gift className="h-6 w-6 text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
          </div>
          <p className="text-muted-foreground">Loading redemption portal...</p>
        </div>
      </div>
    );
  }

  const selectedVendorName = vendors.find(v => v.id === selectedVendor)?.business_name;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background">
      <div className="container mx-auto px-4 py-8 md:py-12 max-w-xl">
        
        {/* Back Button */}
        <Link 
          to="/orders" 
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Orders
        </Link>

        {/* Header */}
        <div className="text-center mb-8">
          <div className="relative inline-block">
            <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-accent/20 blur-2xl rounded-full"></div>
            <div className="relative inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-primary to-accent shadow-lg mb-4">
              <Ticket className="h-10 w-10 text-white" />
            </div>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold mb-3 bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
            Redeem Reward
          </h1>
          <p className="text-muted-foreground max-w-sm mx-auto">
            Scan or enter a customer's reward code to validate and apply their reward
          </p>
        </div>

        {/* Success State */}
        {redeemed && (
          <Card className="mb-6 border-2 border-primary bg-gradient-to-br from-primary/5 to-accent/5 overflow-hidden">
            <CardContent className="pt-8 pb-8">
              <div className="text-center space-y-5">
                <div className="relative inline-block">
                  <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full animate-pulse"></div>
                  <div className="relative inline-flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br from-primary to-accent">
                    <PartyPopper className="h-12 w-12 text-white" />
                  </div>
                </div>
                <div>
                  <h3 className="font-bold text-2xl text-foreground mb-2">Reward Applied! 🎉</h3>
                  <p className="text-muted-foreground">
                    The customer's reward has been successfully redeemed
                  </p>
                </div>
                <div className="bg-background rounded-xl p-5 border shadow-sm">
                  <p className="text-sm text-muted-foreground mb-2">Reward Applied</p>
                  <Badge className="bg-gradient-to-r from-primary to-accent text-white text-lg px-5 py-2 font-semibold">
                    {validatedReward?.reward_type_label}
                  </Badge>
                </div>
                <Button onClick={resetForm} size="lg" className="mt-4">
                  <Sparkles className="mr-2 h-4 w-4" />
                  Redeem Another Code
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {!redeemed && (
          <>
            {/* Store Selection */}
            {vendors.length > 1 && (
              <Card className="mb-5 border shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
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
            )}

            {vendors.length === 1 && (
              <div className="mb-5 p-4 bg-muted/50 rounded-xl border flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Store className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Redeeming at</p>
                  <p className="font-semibold">{selectedVendorName}</p>
                </div>
              </div>
            )}

            {/* Code Entry */}
            <Card className="mb-5 border shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <Gift className="h-5 w-5 text-primary" />
                  Enter Reward Code
                </CardTitle>
                <CardDescription>
                  Type or paste the customer's reward code
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="code" className="sr-only">Reward code</Label>
                  <Input
                    id="code"
                    aria-label="Reward code"
                    placeholder="KOTAKINGS-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX"
                    value={rewardCode}
                    onChange={(e) => {
                      setRewardCode(e.target.value.toUpperCase());
                      setValidatedReward(null);
                    }}
                    className="font-mono text-sm h-14 text-center tracking-wide"
                    disabled={validating || redeeming}
                  />
                </div>

                <Button
                  onClick={handleValidateCode}
                  disabled={!selectedVendor || !rewardCode.trim() || validating}
                  className="w-full h-12"
                  size="lg"
                >
                  {validating ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Checking Code...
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
            {validatedReward?.valid && (
              <Card className="mb-5 border-2 border-primary shadow-lg overflow-hidden">
                <div className="h-1.5 bg-gradient-to-r from-primary to-accent"></div>
                <CardContent className="pt-6">
                  <div className="space-y-5">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
                        <CheckCircle2 className="h-8 w-8 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-bold text-xl text-foreground">Valid Code!</h3>
                        <p className="text-sm text-muted-foreground">Ready to apply reward</p>
                      </div>
                    </div>

                    <div className="bg-gradient-to-br from-muted/80 to-muted rounded-xl p-5 space-y-4">
                      <div className="text-center pb-3 border-b border-border/50">
                        <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Reward</p>
                        <Badge className="bg-gradient-to-r from-primary to-accent text-white text-lg px-4 py-1.5">
                          {validatedReward.reward_type_label}
                        </Badge>
                      </div>
                      
                      <div className="space-y-3 text-sm">
                        <div className="flex items-start justify-between gap-4">
                          <span className="text-muted-foreground">Description</span>
                          <span className="text-right font-medium">{validatedReward.description}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground flex items-center gap-1.5">
                            <User className="h-4 w-4" /> Customer
                          </span>
                          <span className="font-mono text-xs bg-background px-2 py-1 rounded">{validatedReward.customer_email_masked}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground flex items-center gap-1.5">
                            <Clock className="h-4 w-4" /> Expires
                          </span>
                          <span className="font-medium">{format(new Date(validatedReward.expires_at!), 'dd MMM yyyy')}</span>
                        </div>
                      </div>
                    </div>

                    <Alert className="border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      <AlertTitle className="text-amber-800 dark:text-amber-200">Verify Customer</AlertTitle>
                      <AlertDescription className="text-amber-700 dark:text-amber-300">
                        Please confirm the customer matches the email shown before redeeming.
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
                        className="flex-1 h-12 bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90"
                      >
                        {redeeming ? (
                          <>
                            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                            Applying...
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="mr-2 h-5 w-5" />
                            Apply Reward
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Validation Result - Invalid */}
            {validatedReward && !validatedReward.valid && (
              <Card className="mb-5 border-2 border-destructive/50 bg-destructive/5">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center flex-shrink-0">
                      <XCircle className="h-7 w-7 text-destructive" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg text-destructive">Code Not Valid</h3>
                      <p className="text-sm text-muted-foreground mt-1">{validatedReward.error}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}

        {/* Help Text */}
        <p className="text-center text-xs text-muted-foreground mt-8">
          Having issues? Contact support for assistance with reward codes.
        </p>
      </div>
    </div>
  );
};

export default RedeemReward;