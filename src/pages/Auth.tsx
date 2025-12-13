import { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { PasswordStrengthIndicator, getPasswordStrength } from '@/components/ui/password-strength-indicator';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, Mail, Lock, User, MapPin, Store, Fingerprint } from 'lucide-react';
import { supabase } from '@/integrations/supabase/cloudClient';
import { toast } from 'sonner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useApprovedVendors } from '@/hooks/useApprovedVendors';
import { useBiometricAuth } from '@/hooks/useBiometricAuth';

const Auth = () => {
  const navigate = useNavigate();
  const {
    signIn,
    signUp,
    user,
    loading: authLoading
  } = useAuth();
  const { vendorOptions, loading: vendorsLoading } = useApprovedVendors();
  const { 
    isAvailable: biometricAvailable, 
    isChecking: biometricChecking, 
    biometryType,
    isNativePlatform,
    verifyIdentity, 
    saveCredentials, 
    getCredentials,
    hasStoredCredentials 
  } = useBiometricAuth();
  
  const [isLoading, setIsLoading] = useState(false);
  const [isBiometricLoading, setIsBiometricLoading] = useState(false);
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
  const [hasSavedBiometric, setHasSavedBiometric] = useState(false);

  // Check if user has saved biometric credentials
  useEffect(() => {
    const checkSavedCredentials = async () => {
      if (biometricAvailable && !biometricChecking) {
        const hasCreds = await hasStoredCredentials();
        setHasSavedBiometric(hasCreds);
      }
    };
    checkSavedCredentials();
  }, [biometricAvailable, biometricChecking, hasStoredCredentials]);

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
      // Pass selected store to signUp so it's saved with the profile
      const storeToSave = selectedStore && selectedStore !== 'none' ? selectedStore : undefined;
      const { error } = await signUp(emailInput, passwordInput, fullNameInput, storeToSave);
      
      if (error) {
        toast.error(error.message || 'Failed to create account');
        triggerShake();
        setIsLoading(false);
        return;
      }

      // Save credentials for biometric login if available
      if (biometricAvailable) {
        await saveCredentials(emailInput, passwordInput);
      }

      toast.success('Account created successfully!');
      navigate('/');
    } catch (err: any) {
      console.error('Signup error:', err);
      toast.error(err.message || 'Failed to create account');
      triggerShake();
    } finally {
      setIsLoading(false);
    }
  };

  const handleBiometricAuth = async () => {
    if (!biometricAvailable) {
      toast.error('Biometric authentication not available on this device.');
      return;
    }

    setIsBiometricLoading(true);
    
    try {
      // First verify identity with biometrics
      const verified = await verifyIdentity('Authenticate to sign in');
      
      if (!verified) {
        toast.error('Biometric authentication failed or was cancelled.');
        triggerShake();
        setIsBiometricLoading(false);
        return;
      }

      // Check if we have stored credentials (for returning users)
      const credentials = await getCredentials();
      
      if (credentials && credentials.username && credentials.password) {
        // Sign in with stored credentials
        const { error } = await signIn(credentials.username, credentials.password);
        
        if (error) {
          toast.error('Authentication failed. Please sign in with email and password.');
          triggerShake();
        } else {
          toast.success('Signed in with biometrics!');
          navigate('/');
        }
      } else {
        // No stored credentials - user needs to sign up first or save credentials
        if (isSignUp) {
          // For signup, check if form is valid first
          if (!emailInput || !passwordInput || !fullNameInput) {
            toast.error('Please fill in all required fields first, then use biometric authentication.');
            triggerShake();
            setIsBiometricLoading(false);
            return;
          }
          
          // Validate password
          if (passwordInput !== confirmPasswordInput) {
            toast.error('Passwords do not match.');
            triggerShake();
            setIsBiometricLoading(false);
            return;
          }
          
          const strength = getPasswordStrength(passwordInput);
          if (strength === 'weak') {
            toast.error('Please choose a stronger password.');
            triggerShake();
            setIsBiometricLoading(false);
            return;
          }
          
          // Create account
          const storeToSave = selectedStore && selectedStore !== 'none' ? selectedStore : undefined;
          const { error } = await signUp(emailInput, passwordInput, fullNameInput, storeToSave);
          
          if (error) {
            toast.error(error.message || 'Failed to create account');
            triggerShake();
          } else {
            // Save credentials for future biometric logins
            await saveCredentials(emailInput, passwordInput);
            toast.success('Account created! You can now use biometrics to sign in.');
            navigate('/');
          }
        } else {
          // For sign in without stored credentials
          if (!emailInput || !passwordInput) {
            toast.error('Please enter your email and password first, then use biometric to save credentials.');
            triggerShake();
            setIsBiometricLoading(false);
            return;
          }
          
          // Sign in and save credentials
          const { error } = await signIn(emailInput, passwordInput);
          
          if (!error) {
            await saveCredentials(emailInput, passwordInput);
            toast.success('Signed in! Biometric login enabled for next time.');
            navigate('/');
          } else {
            toast.error('Sign in failed. Please check your credentials.');
            triggerShake();
          }
        }
      }
    } catch (err: any) {
      console.error('Biometric auth error:', err);
      toast.error('Biometric authentication failed. Please try again.');
      triggerShake();
    } finally {
      setIsBiometricLoading(false);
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
            
            <Button type="submit" disabled={isLoading || isBiometricLoading} className="w-full h-12 bg-button-gradient hover:shadow-glow border-0 text-white font-medium rounded-xl transition-all duration-300 hover:scale-[1.02]">
              {isLoading ? <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {isForgotPassword ? 'Sending email...' : isSignUp ? 'Creating account...' : 'Signing in...'}
                </> : isForgotPassword ? 'SEND RESET EMAIL' : isSignUp ? 'SIGN UP' : 'LOGIN'}
            </Button>

            {/* Biometric Authentication Button */}
            {!isForgotPassword && !biometricChecking && (
              biometricAvailable ? (
                <div className="flex flex-col items-center gap-2 pt-2">
                  <div className="flex items-center gap-2 text-white/40">
                    <div className="h-px w-12 bg-white/20"></div>
                    <span className="text-xs">or</span>
                    <div className="h-px w-12 bg-white/20"></div>
                  </div>
                  <Button 
                    type="button" 
                    onClick={handleBiometricAuth} 
                    disabled={isLoading || isBiometricLoading}
                    variant="outline"
                    className="w-full h-12 bg-white/10 border-white/30 text-white hover:bg-white/20 hover:border-white/50 font-medium rounded-xl transition-all duration-300 flex items-center justify-center gap-2"
                  >
                    {isBiometricLoading ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        Authenticating...
                      </>
                    ) : (
                      <>
                        <Fingerprint className="h-5 w-5" />
                        Continue with {biometryType === 'face' ? 'Face ID' : 'Fingerprint'}
                      </>
                    )}
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 pt-2">
                  <div className="flex items-center gap-2 text-white/40">
                    <div className="h-px w-12 bg-white/20"></div>
                    <span className="text-xs">or</span>
                    <div className="h-px w-12 bg-white/20"></div>
                  </div>
                  <Button 
                    type="button" 
                    disabled
                    variant="outline"
                    className="w-full h-12 bg-white/5 border-white/20 text-white/50 font-medium rounded-xl flex items-center justify-center gap-2 cursor-not-allowed"
                  >
                    <Fingerprint className="h-5 w-5" />
                    Continue with Fingerprint
                  </Button>
                  <p className="text-white/40 text-xs text-center">
                    Biometric not available on this device
                  </p>
                </div>
              )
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