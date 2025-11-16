import { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { getStoreById } from '@/config/stores';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, Mail, Lock, User, MapPin } from 'lucide-react';
import { supabase } from '@/integrations/supabase/cloudClient';
import { toast } from 'sonner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { storeOptions } from '@/config/stores';

const Auth = () => {
  const { signIn, signUp, user, loading: authLoading, isAdmin, isOwner, ownerVendorId, profile } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [selectedStore, setSelectedStore] = useState<string>('');
  
  // Role-based routing after login
  useEffect(() => {
    if (user && !authLoading) {
      if (isAdmin) {
        navigate('/admin');
      } else if (isOwner && ownerVendorId) {
        navigate(`/owner/${ownerVendorId}`);
      } else if (profile?.nearest_shop) {
        const store = getStoreById(profile.nearest_shop);
        if (store) {
          navigate('/menu');
        }
      }
    }
  }, [user, authLoading, isAdmin, isOwner, ownerVendorId, profile, navigate]);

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
    
    if (!selectedStore) {
      toast.error('Please select your nearest store');
      return;
    }
    
    setIsLoading(true);
    
    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    const fullName = formData.get('fullName') as string;
    
    await signUp(email, password, fullName, selectedStore);
    setIsLoading(false);
  };

  const handleForgotPassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    
    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/#/auth`,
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
    return (
      <div className="min-h-screen flex items-center justify-center bg-auth-gradient">
        <Loader2 className="h-8 w-8 animate-spin text-white" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-auth-gradient relative overflow-hidden">
      {/* Background overlay */}
      <div className="absolute inset-0 bg-black/20"></div>
      
      {/* Glassmorphism card */}
      <div className="relative z-10 w-full max-w-md mx-4">
        <div className="backdrop-blur-glass bg-glass-gradient border border-white/20 rounded-3xl p-8 shadow-glass">
          {/* Avatar */}
          <div className="flex justify-center mb-8">
            <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center">
              <User className="w-10 h-10 text-white/70" />
            </div>
          </div>

          {/* Form */}
          <form onSubmit={isForgotPassword ? handleForgotPassword : (isSignUp ? handleSignUp : handleSignIn)} className="space-y-6">
            {!isForgotPassword && isSignUp && (
              <div className="relative">
                <User className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white/70 w-5 h-5" />
                <Input
                  name="fullName"
                  type="text"
                  placeholder="Display Name"
                  required
                  disabled={isLoading}
                  className="bg-white/10 border-white/20 text-white placeholder:text-white/50 pl-12 h-12 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/40 transition-all"
                />
              </div>
            )}
            
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white/70 w-5 h-5" />
              <Input
                name="email"
                type="email"
                placeholder={isForgotPassword ? "Enter your email" : "Email ID"}
                required
                disabled={isLoading}
                className="bg-white/10 border-white/20 text-white placeholder:text-white/50 pl-12 h-12 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/40 transition-all"
              />
            </div>
            
            {!isForgotPassword && (
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white/70 w-5 h-5" />
                <Input
                  name="password"
                  type="password"
                  placeholder="Password"
                  required
                  disabled={isLoading}
                  minLength={6}
                  className="bg-white/10 border-white/20 text-white placeholder:text-white/50 pl-12 h-12 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/40 transition-all"
                />
              </div>
            )}

            {!isForgotPassword && isSignUp && (
              <div className="space-y-2">
                <Label htmlFor="store" className="text-white/90 text-sm font-medium">
                  Select Your Nearest Store *
                </Label>
                <Select value={selectedStore} onValueChange={setSelectedStore} required>
                  <SelectTrigger className="bg-white/10 border-white/20 text-white h-12 rounded-xl backdrop-blur-sm focus:bg-white/15 focus:border-white/40 transition-all">
                    <MapPin className="w-5 h-5 mr-2 text-white/70" />
                    <SelectValue placeholder="Available Nearby Shops" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border">
                    {storeOptions.map((store) => (
                      <SelectItem key={store.value} value={store.value}>
                        {store.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {!isSignUp && !isForgotPassword && (
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="remember"
                    checked={rememberMe}
                    onCheckedChange={(checked) => setRememberMe(checked as boolean)}
                    className="border-white/40 data-[state=checked]:bg-white/20 data-[state=checked]:border-white/60"
                  />
                  <Label htmlFor="remember" className="text-white/80 text-sm cursor-pointer">
                    Remember me
                  </Label>
                </div>
                <button
                  type="button"
                  onClick={() => setIsForgotPassword(true)}
                  className="text-white/60 hover:text-white/80 text-sm transition-colors"
                >
                  Forgot Password?
                </button>
              </div>
            )}
            
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 bg-button-gradient hover:shadow-glow border-0 text-white font-medium rounded-xl transition-all duration-300 hover:scale-[1.02]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {isForgotPassword ? 'Sending email...' : (isSignUp ? 'Creating account...' : 'Signing in...')}
                </>
              ) : (
                isForgotPassword ? 'SEND RESET EMAIL' : (isSignUp ? 'SIGN UP' : 'LOGIN')
              )}
            </Button>
          </form>

          {/* Toggle between sign in and sign up */}
          <div className="mt-6 text-center space-y-2">
            {isForgotPassword ? (
              <button
                type="button"
                onClick={() => setIsForgotPassword(false)}
                className="text-white/80 hover:text-white text-sm transition-colors"
              >
                Back to Sign In
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsSignUp(!isSignUp)}
                className="text-white/80 hover:text-white text-sm transition-colors"
              >
                {isSignUp 
                  ? "Already have an account? Sign In" 
                  : "Don't have an account? Sign Up"
                }
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;