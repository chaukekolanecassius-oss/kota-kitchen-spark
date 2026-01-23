import { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import AnimatedAuthButton from '@/components/AnimatedAuthButton';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { PasswordStrengthIndicator, getPasswordStrength } from '@/components/ui/password-strength-indicator';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, Mail, Lock, User, MapPin, Store } from 'lucide-react';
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
    loading: authLoading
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

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/`,
        },
      });
      if (error) {
        toast.error(error.message);
      }
    } catch (err: any) {
      toast.error('Failed to sign in with Google');
    } finally {
      setIsLoading(false);
    }
  };

  // Redirect if already authenticated
  if (user && !authLoading) {
    return <Navigate to="/" replace />;
  }
  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    await signIn(email, password);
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

            {!isForgotPassword && isSignUp && <div className="space-y-2">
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

            {/* Divider */}
            {!isForgotPassword && (
              <div className="flex items-center gap-4 my-6">
                <div className="flex-1 h-px bg-white/20"></div>
                <span className="text-white/60 text-sm">or</span>
                <div className="flex-1 h-px bg-white/20"></div>
              </div>
            )}

            {/* Google Sign In Button */}
            {!isForgotPassword && (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-3 bg-white hover:bg-white/90 text-gray-700 font-medium h-12 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Continue with Google
              </button>
            )}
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