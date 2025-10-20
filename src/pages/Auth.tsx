import { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Mail, Lock, User, Eye, EyeOff } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

// Import menu images for slideshow
import breakfastKota from '@/assets/breakfast-kota-supreme.jpg';
import classicKota from '@/assets/classic-kota-cut.jpg';
import megaLoadedKota from '@/assets/mega-loaded-kota.jpg';
import loadedChips from '@/assets/loaded-chips-combo.jpg';
import gourmetBurgers from '@/assets/gourmet-burgers.jpg';
import wrappedKotas from '@/assets/wrapped-kotas.jpg';
import loadedKotaBoard from '@/assets/loaded-kota-board.jpg';
import supremeLoadedChips from '@/assets/supreme-loaded-chips.jpg';

const menuImages = [
  breakfastKota,
  classicKota,
  megaLoadedKota,
  loadedChips,
  gourmetBurgers,
  wrappedKotas,
  loadedKotaBoard,
  supremeLoadedChips,
];

const Auth = () => {
  const { signIn, signUp, user, loading: authLoading } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Slideshow effect
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % menuImages.length);
    }, 4000); // Change image every 4 seconds

    return () => clearInterval(interval);
  }, []);
  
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
    setIsLoading(true);
    
    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    const fullName = formData.get('fullName') as string;
    
    await signUp(email, password, fullName);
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
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-amber-50 via-orange-50 to-amber-100">
      {/* Left side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-gray-800">Kota Kings</h1>
          </div>

          {/* Form Card */}
          <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-8 shadow-xl">
            <div className="mb-6">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">
                {isForgotPassword ? 'Reset Password' : (isSignUp ? 'Create an account' : 'Welcome back')}
              </h2>
              <p className="text-gray-600 text-sm">
                {isForgotPassword 
                  ? 'Enter your email to reset your password' 
                  : (isSignUp ? 'Sign up to order delicious Kotas' : 'Sign in to your account')
                }
              </p>
            </div>

            <form onSubmit={isForgotPassword ? handleForgotPassword : (isSignUp ? handleSignUp : handleSignIn)} className="space-y-4">
              {!isForgotPassword && isSignUp && (
                <div>
                  <Label htmlFor="fullName" className="text-gray-700 text-sm mb-2 block">Full name</Label>
                  <Input
                    id="fullName"
                    name="fullName"
                    type="text"
                    placeholder="Amélie Laurent"
                    required
                    disabled={isLoading}
                    className="bg-gray-50 border-gray-200 text-gray-900 h-12 rounded-xl focus:border-primary focus:ring-primary"
                  />
                </div>
              )}
              
              <div>
                <Label htmlFor="email" className="text-gray-700 text-sm mb-2 block">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="amelielaurent7622@gmail.com"
                  required
                  disabled={isLoading}
                  className="bg-gray-50 border-gray-200 text-gray-900 h-12 rounded-xl focus:border-primary focus:ring-primary"
                />
              </div>
              
              {!isForgotPassword && (
                <div>
                  <Label htmlFor="password" className="text-gray-700 text-sm mb-2 block">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••••••••••"
                      required
                      disabled={isLoading}
                      minLength={6}
                      className="bg-gray-50 border-gray-200 text-gray-900 h-12 rounded-xl focus:border-primary focus:ring-primary pr-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
              )}

              {!isSignUp && !isForgotPassword && (
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => setIsForgotPassword(true)}
                    className="text-primary hover:text-primary/80 text-sm transition-colors"
                  >
                    Forgot Password?
                  </button>
                </div>
              )}
              
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-12 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white font-semibold rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {isForgotPassword ? 'Sending...' : (isSignUp ? 'Creating...' : 'Signing in...')}
                  </>
                ) : (
                  isForgotPassword ? 'Send Reset Email' : (isSignUp ? 'Submit' : 'Sign In')
                )}
              </Button>
            </form>

            {/* Toggle between sign in and sign up */}
            <div className="mt-6 text-center">
              {isForgotPassword ? (
                <button
                  type="button"
                  onClick={() => setIsForgotPassword(false)}
                  className="text-gray-600 hover:text-gray-900 text-sm transition-colors"
                >
                  Back to Sign In
                </button>
              ) : (
                <p className="text-sm text-gray-600">
                  {isSignUp ? "Have an account? " : "Don't have an account? "}
                  <button
                    type="button"
                    onClick={() => setIsSignUp(!isSignUp)}
                    className="text-primary hover:text-primary/80 font-medium transition-colors underline"
                  >
                    {isSignUp ? "Sign in" : "Sign up"}
                  </button>
                </p>
              )}
            </div>

            {!isForgotPassword && (
              <div className="mt-6 text-center">
                <a
                  href="#"
                  className="text-xs text-gray-500 hover:text-gray-700 transition-colors"
                >
                  Terms & Conditions
                </a>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right side - Image Slideshow */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden rounded-l-[3rem] bg-gradient-to-br from-gray-900 to-gray-800">
        {/* Slideshow images */}
        {menuImages.map((image, index) => (
          <div
            key={index}
            className={`absolute inset-0 transition-opacity duration-1000 ${
              index === currentImageIndex ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <img
              src={image}
              alt={`Menu item ${index + 1}`}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
          </div>
        ))}
        
        {/* Slideshow indicators */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-2 z-10">
          {menuImages.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentImageIndex(index)}
              className={`w-2 h-2 rounded-full transition-all ${
                index === currentImageIndex 
                  ? 'bg-white w-8' 
                  : 'bg-white/50 hover:bg-white/75'
              }`}
            />
          ))}
        </div>

        {/* Branding overlay */}
        <div className="absolute top-8 left-8 text-white z-10">
          <h3 className="text-2xl font-bold mb-2">Taste the King of Street Food</h3>
          <p className="text-white/80">Authentic Kotas & More</p>
        </div>
      </div>
    </div>
  );
};

export default Auth;