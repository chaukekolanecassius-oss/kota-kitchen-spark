import { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { PasswordStrengthIndicator, getPasswordStrength } from '@/components/ui/password-strength-indicator';
import { Loader2, Mail, Lock, User, Store, Eye, EyeOff, MapPin } from 'lucide-react';
import { supabase } from '@/integrations/supabase/cloudClient';
import { toast } from 'sonner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useApprovedVendors } from '@/hooks/useApprovedVendors';
import './Auth.css';

const Auth = () => {
  const navigate = useNavigate();
  const { signIn, signUp, user, loading: authLoading } = useAuth();
  const { vendorOptions, loading: vendorsLoading } = useApprovedVendors();
  
  const [isLoading, setIsLoading] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  // Form states
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [fullNameInput, setFullNameInput] = useState('');
  const [selectedStore, setSelectedStore] = useState<string>('');
  
  // Vendor owner detection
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
      if (!isActive || !emailInput || emailInput.length < 5) {
        setIsVendorOwner(false);
        setVendorStoreName('');
        return;
      }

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
            setSelectedStore(data.id);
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
  }, [emailInput, isActive]);

  // Redirect if already authenticated
  if (user && !authLoading) {
    return <Navigate to="/" replace />;
  }

  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    const result = await signIn(loginEmail, loginPassword);
    if (result.error) {
      triggerShake();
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
      const { error } = await signUp(emailInput, passwordInput, fullNameInput, storeToSave);
      
      if (error) {
        toast.error(error.message || 'Failed to create account');
        triggerShake();
        setIsLoading(false);
        return;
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

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className={`auth-container ${isActive ? 'active' : ''} ${shakeForm ? 'shake' : ''}`}>
        
        {/* Login Form Box */}
        <div className="form-box login">
          <form onSubmit={handleSignIn}>
            <h2 className="animation" style={{ '--D': 0, '--S': 21 } as React.CSSProperties}>Login</h2>
            
            <div className="input-box animation" style={{ '--D': 1, '--S': 22 } as React.CSSProperties}>
              <input 
                type="email" 
                required 
                disabled={isLoading}
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
              />
              <label>Email</label>
              <Mail className="icon w-5 h-5" />
            </div>
            
            <div className="input-box animation" style={{ '--D': 2, '--S': 23 } as React.CSSProperties}>
              <input 
                type={showPassword ? 'text' : 'password'}
                required 
                disabled={isLoading}
                minLength={6}
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
              />
              <label>Password</label>
              <button 
                type="button" 
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            
            <button type="submit" className="auth-btn animation" style={{ '--D': 3, '--S': 24 } as React.CSSProperties} disabled={isLoading}>
              {isLoading ? (
                <>
                  <span className="loading-spinner" />
                  Signing in...
                </>
              ) : 'Login'}
            </button>
            
            <div className="regi-link animation" style={{ '--D': 4, '--S': 25 } as React.CSSProperties}>
              <p>Don't have an account? <button type="button" onClick={() => setIsActive(true)}>Sign Up</button></p>
            </div>
          </form>
        </div>

        {/* Login Info Content */}
        <div className="info-content login">
          <h2 className="animation" style={{ '--D': 0, '--S': 20 } as React.CSSProperties}>Welcome<br />Back!</h2>
          <p className="animation" style={{ '--D': 1, '--S': 21 } as React.CSSProperties}>
            We are happy to have you with us again. If you need anything, we are here to help.
          </p>
        </div>

        {/* Register Form Box */}
        <div className="form-box register">
          <form onSubmit={handleSignUp}>
            <h2 className="animation" style={{ '--li': 17, '--S': 0 } as React.CSSProperties}>Register</h2>
            
            <div className="input-box animation" style={{ '--li': 18, '--S': 1 } as React.CSSProperties}>
              <input 
                type="text" 
                required 
                disabled={isLoading}
                value={fullNameInput}
                onChange={(e) => setFullNameInput(e.target.value)}
              />
              <label>Username</label>
              <User className="icon w-5 h-5" />
            </div>
            
            <div className="input-box animation" style={{ '--li': 19, '--S': 2 } as React.CSSProperties}>
              <input 
                type="email" 
                required 
                disabled={isLoading}
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
              />
              <label>Email</label>
              <Mail className="icon w-5 h-5" />
            </div>
            
            <div className="input-box animation" style={{ '--li': 20, '--S': 3 } as React.CSSProperties}>
              <input 
                type={showPassword ? 'text' : 'password'}
                required 
                disabled={isLoading}
                minLength={6}
                value={passwordInput}
                onChange={(e) => { setPasswordInput(e.target.value); setConfirmPasswordInput(''); }}
              />
              <label>Password</label>
              <button 
                type="button" 
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            
            {passwordInput && (
              <div className="password-strength-wrapper animation" style={{ '--li': 20, '--S': 3 } as React.CSSProperties}>
                <PasswordStrengthIndicator password={passwordInput} />
              </div>
            )}
            
            <div className="input-box animation" style={{ '--li': 21, '--S': 4 } as React.CSSProperties}>
              <input 
                type={showConfirmPassword ? 'text' : 'password'}
                required 
                disabled={isLoading}
                minLength={6}
                value={confirmPasswordInput}
                onChange={(e) => setConfirmPasswordInput(e.target.value)}
              />
              <label>Confirm Password</label>
              <button 
                type="button" 
                className="password-toggle"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            
            {confirmPasswordInput && (
              <p className={`password-match animation ${passwordInput === confirmPasswordInput ? 'match' : 'no-match'}`} style={{ '--li': 21, '--S': 4 } as React.CSSProperties}>
                {passwordInput === confirmPasswordInput ? '✓ Passwords match' : '✗ Passwords do not match'}
              </p>
            )}
            
            {/* Store Selection */}
            <div className="store-select-wrapper animation" style={{ '--li': 22, '--S': 5 } as React.CSSProperties}>
              {isVendorOwner ? (
                <div className="vendor-badge">
                  <Store className="icon w-5 h-5" />
                  <div>
                    <p>{vendorStoreName}</p>
                    <small>You're registered as the owner of this store</small>
                  </div>
                </div>
              ) : checkingVendor ? (
                <div className="flex items-center gap-2 text-muted-foreground text-sm mt-4">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Checking store ownership...
                </div>
              ) : vendorsLoading ? (
                <div className="flex items-center gap-2 text-muted-foreground text-sm mt-4">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Loading stores...
                </div>
              ) : vendorOptions.length > 0 && (
                <>
                  <label>
                    <MapPin className="inline w-4 h-4 mr-1" />
                    Select Nearby Store
                  </label>
                  <Select value={selectedStore} onValueChange={setSelectedStore}>
                    <SelectTrigger className="w-full mt-2 bg-background border-border">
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
                </>
              )}
            </div>
            
            <button type="submit" className="auth-btn animation" style={{ '--li': 23, '--S': 6 } as React.CSSProperties} disabled={isLoading}>
              {isLoading ? (
                <>
                  <span className="loading-spinner" />
                  Creating account...
                </>
              ) : 'Register'}
            </button>
            
            <div className="regi-link animation" style={{ '--li': 24, '--S': 7 } as React.CSSProperties}>
              <p>Already have an account? <button type="button" onClick={() => setIsActive(false)}>Sign In</button></p>
            </div>
          </form>
        </div>

        {/* Register Info Content */}
        <div className="info-content register">
          <h2 className="animation" style={{ '--li': 17, '--S': 0 } as React.CSSProperties}>Welcome!</h2>
          <p className="animation" style={{ '--li': 18, '--S': 1 } as React.CSSProperties}>
            We're delighted to have you here. If you need any assistance, feel free to reach out.
          </p>
        </div>

        {/* Curved Shapes - Animated Background Elements */}
        <div className="curved-shape"></div>
        <div className="curved-shape2"></div>
      </div>
    </div>
  );
};

export default Auth;
