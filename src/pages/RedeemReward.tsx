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
  User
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
      }, 5000);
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
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted">
      <div className="container mx-auto px-4 py-6 md:py-8 max-w-2xl">
        <div className="mb-6 md:mb-8 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
            <Ticket className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold mb-2 bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Redeem Reward
          </h1>
          <p className="text-muted-foreground">
            Enter a customer's reward code to validate and redeem
          </p>
        </div>

        {/* Store Selection */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Store className="h-5 w-5" />
              Your Store
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={selectedVendor} onValueChange={setSelectedVendor}>
              <SelectTrigger>
                <SelectValue placeholder="Select your store" />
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
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Gift className="h-5 w-5" />
              Reward Code
            </CardTitle>
            <CardDescription>
              Enter the customer's reward code exactly as shown
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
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
                className="font-mono text-sm"
                disabled={validating || redeeming || redeemed}
              />
            </div>

            <Button
              onClick={handleValidateCode}
              disabled={!selectedVendor || !rewardCode.trim() || validating || redeemed}
              className="w-full"
            >
              {validating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Validating...
                </>
              ) : (
                'Validate Code'
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Validation Result */}
        {validatedReward && !redeemed && (
          <Card className={`mb-6 border-2 ${validatedReward.valid ? 'border-primary' : 'border-destructive'}`}>
            <CardContent className="pt-6">
              {validatedReward.valid ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 text-primary">
                    <CheckCircle2 className="h-8 w-8" />
                    <div>
                      <h3 className="font-bold text-lg">Valid Code!</h3>
                      <p className="text-sm text-muted-foreground">Ready to redeem</p>
                    </div>
                  </div>

                  <div className="bg-muted rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Reward:</span>
                      <Badge className="bg-primary text-lg px-3 py-1">
                        {validatedReward.reward_type_label}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Description:</span>
                      <span className="text-right text-sm">{validatedReward.description}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground flex items-center gap-1">
                        <User className="h-4 w-4" /> Customer:
                      </span>
                      <span className="font-mono">{validatedReward.customer_email_masked}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground flex items-center gap-1">
                        <Clock className="h-4 w-4" /> Expires:
                      </span>
                      <span>{format(new Date(validatedReward.expires_at!), 'dd MMM yyyy')}</span>
                    </div>
                  </div>

                  <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Confirm with customer</AlertTitle>
                    <AlertDescription>
                      Verify the customer's identity matches the email shown before confirming redemption.
                    </AlertDescription>
                  </Alert>

                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      onClick={resetForm}
                      className="flex-1"
                      disabled={redeeming}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleRedeemCode}
                      disabled={redeeming}
                      className="flex-1"
                    >
                      {redeeming ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Redeeming...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="mr-2 h-4 w-4" />
                          Confirm Redemption
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 text-destructive">
                  <XCircle className="h-8 w-8 flex-shrink-0" />
                  <div>
                    <h3 className="font-bold text-lg">Invalid Code</h3>
                    <p className="text-sm">{validatedReward.error}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Success State */}
        {redeemed && (
          <Card className="mb-6 border-2 border-primary bg-primary/5">
            <CardContent className="pt-6">
              <div className="text-center space-y-4">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10">
                  <CheckCircle2 className="h-10 w-10 text-primary" />
                </div>
                <h3 className="font-bold text-2xl text-primary">Reward Redeemed!</h3>
                <p className="text-muted-foreground">
                  The reward has been successfully applied. Please provide the customer with their reward.
                </p>
                <div className="bg-white dark:bg-background rounded-lg p-4">
                  <Badge className="bg-primary text-lg px-4 py-2">
                    {validatedReward?.reward_type_label}
                  </Badge>
                </div>
                <Button onClick={resetForm} className="mt-4">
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
