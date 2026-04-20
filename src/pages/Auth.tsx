import { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import AnimatedAuthButton from '@/components/AnimatedAuthButton';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { PasswordStrengthIndicator, getPasswordStrength } from '@/components/ui/password-strength-indicator';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Loader2, Mail, Lock, User, MapPin, Store, Building2, Phone } from 'lucide-react';
import { supabase } from '@/integrations/supabase/cloudClient';
import { toast } from 'sonner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useApprovedVendors } from '@/hooks/useApprovedVendors';
import { getFunctionErrorMessage } from '@/lib/functionError';

const Auth = () => {
  const navigate = useNavigate();
  const {
    signIn,
    signUp,
    user,
    loading: authLoading,
    isVendorOwner: isAuthVendorOwner,
    vendorProfileComplete,
  } = useAuth();
  const { vendorOptions, loading: vendorsLoading } = useApprovedVendors();
  const [isLoading, setIsLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [selectedStore, setSelectedStore] = useState<string>('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [fullNameInput, setFullNameInput] = useState('');
  const [isVendorOwner, setIsVendorOwner] = useState(false);
  const [vendorStoreName, setVendorStoreName] = useState<string>('');
  const [checkingVendor, setCheckingVendor] = useState(false);
  const [shakeForm, setShakeForm] = useState(false);
  const [isBusinessSignup, setIsBusinessSignup] = useState(false);
  const [businessName, setBusinessName] = useState('');
  const [businessPhone, setBusinessPhone] = useState('');

  const triggerShake = () => {
    setShakeForm(true);
    setTimeout(() => setShakeForm(false), 500);
  };

  // Check if email is a vendor owner when email changes during signup
  useEffect(() => {
    const checkVendorOwnership = async () => {
      if (!isSignUp || !emailInput || emailInput.length < 5) {
        setIsVendorOwner(false);
        setVendorStoreName('');
        return;
      }

      // Debounce the check
      const timeoutId = setTimeout(async () => {
        setCheckingVendor(true);
        try {
          const { data, error } = await supabase
            .from('vendors')
            .select('id, business_name')
            .ilike('email', emailInput)
            .eq('status', 'approved')
            .maybeSingle();

          if (data && !error) {
            setIsVendorOwner(true);
            setVendorStoreName(data.business_name);
            setSelectedStore(data.id); // Save vendor ID, not business_name
          } else {
            setIsVendorOwner(false);
            setVendorStoreName('');
          }
        } catch (err) {
          console.error('Error checking vendor ownership:', err);
        } finally {
          setCheckingVendor(false);
        }
      }, 500);

      return () => clearTimeout(timeoutId);
    };

    checkVendorOwnership();
  }, [emailInput, isSignUp]);

  // Redirect if already authenticated
  if (user && !authLoading) {
    if (isAuthVendorOwner && vendorProfileComplete === false) {
      return <Navigate to="/vendor/setup" replace />;
    }
    return <Navigate to="/" replace />;
  }
  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    const formData = new FormData(e.currentTarget);
    const email = (formData.get('email') as string).trim().toLowerCase();
    const password = formData.get('password') as string;
    const { error } = await signIn(email, password);

    // If sign-in failed with invalid credentials, check whether the user
    // started signing up but never completed email verification. If so,
    // resume the verification flow so they can finish creating their account.
    if (error) {
      const msg = (error.message || '').toLowerCase();
      const looksInvalid =
        msg.includes('invalid login credentials') ||
        msg.includes('email or password is incorrect');

      if (looksInvalid) {
        try {
          const { data } = await supabase.functions.invoke('resume-pending-signup', {
            body: { email, password },
          });

          if (data?.pending) {
            toast.success('We sent a fresh verification code to your email. Enter it to finish setting up your account.');
            navigate('/verify-email', {
              state: {
                email,
                password,
                fullName: data.fullName || '',
                selectedStore: data.selectedStore || '',
              },
            });
            setIsLoading(false);
            return;
          }

          // Account exists — they just typed the wrong password
          if (data && data.pending === false) {
            toast.error('Incorrect password. Please try again or use "Forgot password?" to reset it.');
            setIsLoading(false);
            return;
          }
        } catch (resumeErr) {
          console.error('Resume signup check failed:', resumeErr);
        }
      }
    }

    setIsLoading(false);
  };
  const handleSignUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (passwordInput !== confirmPasswordInput) {
      toast.error('Passwords do not match. Please try again.');
      triggerShake();
      return;
    }
    
    const strength = getPasswordStrength(passwordInput);
    if (strength === 'weak') {
      toast.error('Please choose a stronger password. Include uppercase, numbers, or special characters.');
      triggerShake();
      return;
    }

    if (!fullNameInput.trim()) {
      toast.error('Please enter your display name.');
      triggerShake();
      return;
    }
    
    setIsLoading(true);
    
    try {
      const storeToSave = selectedStore && selectedStore !== 'none' ? selectedStore : undefined;
      
      // Send verification code instead of direct signup
      const { data, error } = await supabase.functions.invoke('send-verification-code', {
        body: {
          email: emailInput,
          fullName: fullNameInput,
          password: passwordInput,
          selectedStore: storeToSave,
        },
      });

      // Check for error in response data first (successful HTTP but error in body)
      if (data?.error) {
        toast.error(data.error);
        triggerShake();
        setIsLoading(false);
        return;
      }

      // Handle non-2xx function errors
      if (error) {
        const errorMessage = await getFunctionErrorMessage(error, 'Failed to send verification code');
        toast.error(errorMessage);
        triggerShake();
        setIsLoading(false);
        return;
      }

      toast.success('Verification code sent to your email!');
      
      // Navigate to verify email page with user data
      navigate('/verify-email', {
        state: {
          email: emailInput,
          password: passwordInput,
          fullName: fullNameInput,
          selectedStore: storeToSave,
          isBusinessSignup,
          ...(isBusinessSignup && {
            businessName,
            businessPhone,
          }),
        },
      });
    } catch (err: any) {
      console.error('Signup error:', err);
      const msg = await getFunctionErrorMessage(err, 'Failed to send verification code');
      toast.error(msg);
      triggerShake();
    } finally {
      setIsLoading(false);
    }
  };
  const handleForgotPassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const {
      error
    } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/#/auth`
    });
    if (error) {
      toast.error(error.message);
    } else {
      toast.success('Password reset email sent! Check your inbox.');
      setIsForgotPassword(false);
    }
    setIsLoading(false);
  };
  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-auth-gradient">
        <Loader2 className="h-8 w-8 animate-spin text-white" />
      </div>;
  }
  return <div className="min-h-screen flex items-center justify-center bg-auth-gradient relative overflow-hidden">
      {/* Background overlay */}
      <div className="absolute inset-0 bg-black/20"></div>
      
      {/* Glassmorphism card */}
      <div className="relative z-10 w-full max-w-md mx-4">
        <div className={`backdrop-blur-glass bg-glass-gradient border border-white/20 rounded-3xl p-8 shadow-glass ${shakeForm ? 'animate-shake' : ''}`}>
          {/* Avatar */}
          <div className="flex justify-center mb-8">
            <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center">
              <User className="w-10 h-10 text-white/70" />
            </div>
          </div>

          {/* Form */}
          <form onSubmit={isForgotPassword ? handleForgotPassword : isSignUp ? handleSignUp : handleSignIn} className="space-y-6">
            {!isForgotPassword && isSignUp && <div className="relative">
                <User className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white/70 w-5 h-5" />
                <Input 
                  name="fullName" 
                  type="text" 
                  placeholder="Display Name" 
                  required 
                  disabled={isLoading} 
                  value={fullNameInput}
                  onChange={(e) => setFullNameInput(e.target.value)}
                  className="bg-white/10 border-white/20 text-white placeholder:text-white/50 pl-12 h-12 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/40 transition-all" 
                />
              </div>}
            
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white/70 w-5 h-5" />
              <Input 
                name="email" 
                type="email" 
                placeholder={isForgotPassword ? "Enter your email" : "Email ID"} 
                required 
                disabled={isLoading} 
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="bg-white/10 border-white/20 text-white placeholder:text-white/50 pl-12 h-12 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/40 transition-all" 
              />
            </div>
            
            {!isForgotPassword && <div className="space-y-2">
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white/70 w-5 h-5 z-10" />
                  <PasswordInput 
                    name="password" 
                    placeholder="Password" 
                    required 
                    disabled={isLoading} 
                    minLength={6} 
                    value={passwordInput}
                    onChange={(e) => { setPasswordInput(e.target.value); setConfirmPasswordInput(''); }}
                    className="bg-white/10 border-white/20 text-white placeholder:text-white/50 pl-12 pr-12 h-12 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/40 transition-all" 
                    iconClassName="text-white/70 hover:text-white"
                  />
                </div>
                {isSignUp && <PasswordStrengthIndicator password={passwordInput} />}
              </div>}

            {!isForgotPassword && isSignUp && <div className="space-y-1.5">
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white/70 w-5 h-5 z-10" />
                  <PasswordInput 
                    name="confirmPassword" 
                    placeholder="Confirm Password" 
                    required 
                    disabled={isLoading} 
                    minLength={6} 
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    className="bg-white/10 border-white/20 text-white placeholder:text-white/50 pl-12 pr-12 h-12 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/40 transition-all" 
                    iconClassName="text-white/70 hover:text-white"
                  />
                </div>
                {confirmPasswordInput && (
                  <p className={`text-xs font-medium ${passwordInput === confirmPasswordInput ? 'text-green-500' : 'text-destructive'}`}>
                    {passwordInput === confirmPasswordInput ? '✓ Passwords match' : '✗ Passwords do not match'}
                  </p>
                )}
              </div>}

            {/* Business Registration Toggle */}
            {!isForgotPassword && isSignUp && (
              <div className="flex items-center justify-between bg-white/10 border border-white/20 rounded-xl p-3">
                <div className="flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-white/70" />
                  <Label htmlFor="business-toggle" className="text-white/90 text-sm font-medium cursor-pointer">
                    Register Your Business
                  </Label>
                </div>
                <Switch
                  id="business-toggle"
                  checked={isBusinessSignup}
                  onCheckedChange={setIsBusinessSignup}
                  disabled={isLoading}
                />
              </div>
            )}

            {/* Business Fields */}
            {!isForgotPassword && isSignUp && isBusinessSignup && (
              <div className="space-y-4 border border-white/20 rounded-xl p-4 bg-white/5">
                <p className="text-white/60 text-xs">Fill in your business details below</p>
                <div className="relative">
                  <Building2 className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white/70 w-5 h-5" />
                  <Input
                    placeholder="Business Name"
                    required
                    disabled={isLoading}
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="bg-white/10 border-white/20 text-white placeholder:text-white/50 pl-12 h-12 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/40 transition-all"
                  />
                </div>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white/70 w-5 h-5" />
                  <Input
                    placeholder="Business Phone"
                    required
                    disabled={isLoading}
                    value={businessPhone}
                    onChange={(e) => setBusinessPhone(e.target.value)}
                    className="bg-white/10 border-white/20 text-white placeholder:text-white/50 pl-12 h-12 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/40 transition-all"
                  />
                </div>
                <p className="text-white/90 text-xs leading-relaxed mt-1">
                  Your request will be reviewed by Kota Kings SA. Once approved, you'll receive an email and can then set up your full business profile, menu, and start receiving orders.
                </p>
              </div>
            )}

            {!isForgotPassword && isSignUp && !isBusinessSignup && <div className="space-y-2">
                <Label htmlFor="store" className="text-white/90 text-sm font-medium">
                  {isVendorOwner ? 'Your Store' : 'Available Nearby Shops'}
                </Label>
                <div className="relative">
                  {isVendorOwner ? (
                    <>
                      <Store className="absolute left-4 top-1/2 transform -translate-y-1/2 text-green-400 w-5 h-5 z-10" />
                      <Input 
                        value={vendorStoreName}
                        disabled 
                        className="bg-green-500/20 border-green-400/40 text-green-300 pl-12 h-12 rounded-xl backdrop-blur-sm cursor-not-allowed font-medium" 
                      />
                      <p className="text-green-400 text-xs mt-1">✓ You're registered as the owner of this store</p>
                    </>
                  ) : checkingVendor ? (
                    <>
                      <MapPin className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white/70 w-5 h-5 z-10" />
                      <Input 
                        value="Checking store ownership..." 
                        disabled 
                        className="bg-white/10 border-white/20 text-white/50 pl-12 h-12 rounded-xl backdrop-blur-sm cursor-not-allowed" 
                      />
                    </>
                  ) : (
                    <>
                      <MapPin className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white/70 w-5 h-5 z-10" />
                      {vendorsLoading ? (
                        <Input 
                          value="Loading stores..." 
                          disabled 
                          className="bg-white/10 border-white/20 text-white/50 pl-12 h-12 rounded-xl backdrop-blur-sm cursor-not-allowed" 
                        />
                      ) : vendorOptions.length === 0 ? (
                        <Input 
                          value="No stores available yet" 
                          disabled 
                          className="bg-white/10 border-white/20 text-white/50 pl-12 h-12 rounded-xl backdrop-blur-sm cursor-not-allowed" 
                        />
                      ) : (
                        <Select value={selectedStore} onValueChange={setSelectedStore}>
                          <SelectTrigger className="bg-white/10 border-white/20 text-white pl-12 h-12 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/40 transition-all">
                            <SelectValue placeholder="Select your nearest store" />
                          </SelectTrigger>
                          <SelectContent>
                            {vendorOptions.map(option => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </>
                  )}
                </div>
              </div>}

            {!isSignUp && !isForgotPassword && <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Checkbox id="remember" checked={rememberMe} onCheckedChange={checked => setRememberMe(checked as boolean)} className="border-white/40 data-[state=checked]:bg-white/20 data-[state=checked]:border-white/60" />
                  <Label htmlFor="remember" className="text-white/80 text-sm cursor-pointer">
                    Remember me
                  </Label>
                </div>
                
              </div>}
            
            <AnimatedAuthButton 
              type="submit" 
              disabled={isLoading}
              isLoading={isLoading}
              loadingText={isForgotPassword ? 'Sending email...' : isSignUp ? 'Creating account...' : 'Signing in...'}
            >
              {isForgotPassword ? 'SEND RESET EMAIL' : isSignUp ? 'SIGN UP' : 'LOGIN'}
            </AnimatedAuthButton>
          </form>

          {/* Toggle between sign in and sign up */}
          <div className="mt-6 text-center space-y-2">
            {isForgotPassword ? <button type="button" onClick={() => setIsForgotPassword(false)} className="text-white/80 hover:text-white text-sm transition-colors">
                Back to Sign In
              </button> : <button type="button" onClick={() => setIsSignUp(!isSignUp)} className="text-white/80 hover:text-white text-sm transition-colors">
                {isSignUp ? "Already have an account? Sign In" : "Don't have an account? Sign Up"}
              </button>}
          </div>
        </div>
      </div>
    </div>;
};
export default Auth;