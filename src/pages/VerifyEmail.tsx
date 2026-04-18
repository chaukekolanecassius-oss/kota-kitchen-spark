import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, Mail, ArrowLeft, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/cloudClient';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { getFunctionErrorMessage } from '@/lib/functionError';

const VerifyEmail = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn } = useAuth();
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [error, setError] = useState('');
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Get data from navigation state
  const email = location.state?.email || '';
  const fullName = location.state?.fullName || '';
  const password = location.state?.password || '';
  const selectedStore = location.state?.selectedStore || '';
  const isBusinessSignup = location.state?.isBusinessSignup || false;
  const businessName = location.state?.businessName || '';
  const businessPhone = location.state?.businessPhone || '';

  useEffect(() => {
    // If no email in state, redirect back to auth
    if (!email) {
      navigate('/auth');
    }
  }, [email, navigate]);

  // Countdown timer for resend
  useEffect(() => {
    if (resendCountdown > 0) {
      const timer = setTimeout(() => setResendCountdown(resendCountdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [resendCountdown]);

  const handleInputChange = (index: number, value: string) => {
    // Handle pasted content (multiple digits)
    const digits = value.replace(/\D/g, '');
    
    if (digits.length > 1) {
      // User pasted multiple digits - distribute them
      const pastedDigits = digits.slice(0, 6 - index).split('');
      const newCode = [...code];
      pastedDigits.forEach((digit, i) => {
        if (index + i < 6) {
          newCode[index + i] = digit;
        }
      });
      setCode(newCode);
      setError('');
      
      // Focus the appropriate input
      const nextIndex = Math.min(index + pastedDigits.length, 5);
      inputRefs.current[nextIndex]?.focus();
      return;
    }

    // Single digit input
    if (digits.length === 1 || value === '') {
      const newCode = [...code];
      newCode[index] = digits;
      setCode(newCode);
      setError('');

      // Auto-focus next input
      if (digits && index < 5) {
        inputRefs.current[index + 1]?.focus();
      }
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    // Handle backspace
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent, index: number = 0) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pastedData.length > 0) {
      const newCode = [...code];
      pastedData.split('').forEach((digit, i) => {
        if (index + i < 6) {
          newCode[index + i] = digit;
        }
      });
      setCode(newCode);
      setError('');
      const nextIndex = Math.min(index + pastedData.length, 5);
      inputRefs.current[nextIndex]?.focus();
    }
  };

  const handleVerify = async () => {
    const fullCode = code.join('');
    
    if (fullCode.length !== 6) {
      setError('Please enter the complete 6-digit code');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const { data, error: verifyError } = await supabase.functions.invoke('verify-code', {
        body: { email, code: fullCode }
      });

      // Check for error in response data first
      if (data?.error) {
        setError(data.error);
        setIsLoading(false);
        return;
      }

      // Handle non-2xx function errors
      if (verifyError) {
        const errorMessage = await getFunctionErrorMessage(verifyError, 'Verification failed');
        setError(errorMessage);
        setIsLoading(false);
        return;
      }

      toast.success('Account created successfully! Signing you in...');

      // Sign in the user automatically
      await signIn(email, password);

      // If business signup, also create the pending vendor record so admins can review.
      // The user keeps using their normal account in the meantime.
      if (isBusinessSignup && businessName) {
        try {
          await supabase.functions.invoke('notify-business-registration', {
            body: {
              businessName,
              businessPhone,
              ownerEmail: email,
              ownerName: fullName,
            },
          });
          toast.success(
            "Your business is under review. You can keep using your account — we'll notify you once it's approved."
          );
        } catch (bizErr) {
          console.error('Business registration notification error:', bizErr);
        }
      }

      // Always land on the homepage. Approved vendors will be guided from there.
      navigate('/');
    } catch (err: any) {
      console.error('Verification error:', err);
      const msg = await getFunctionErrorMessage(err, 'Verification failed');
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (!canResend) return;

    setIsResending(true);
    setError('');

    try {
      const { data, error: resendError } = await supabase.functions.invoke('send-verification-code', {
        body: { email, fullName, password, selectedStore }
      });

      // Check for error in response data first
      if (data?.error) {
        setError(data.error);
        toast.error(data.error);
        setIsResending(false);
        return;
      }

      // Handle non-2xx function errors
      if (resendError) {
        const errorMessage = await getFunctionErrorMessage(resendError, 'Failed to resend code');
        setError(errorMessage);
        toast.error(errorMessage);
        setIsResending(false);
        return;
      }

      toast.success('New code sent! Check your email.');
      setCode(['', '', '', '', '', '']);
      setResendCountdown(60);
      setCanResend(false);
      inputRefs.current[0]?.focus();
    } catch (err: any) {
      console.error('Resend error:', err);
      const msg = await getFunctionErrorMessage(err, 'Failed to resend code');
      setError(msg);
      toast.error(msg);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-auth-gradient relative overflow-hidden">
      <div className="absolute inset-0 bg-black/20"></div>
      
      <div className="relative z-10 w-full max-w-md mx-4">
        <div className="backdrop-blur-glass bg-glass-gradient border border-white/20 rounded-3xl p-8 shadow-glass">
          {/* Back button */}
          <button
            onClick={() => navigate('/auth')}
            className="flex items-center gap-2 text-white/70 hover:text-white mb-6 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm">Back to Sign Up</span>
          </button>

          {/* Icon */}
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center">
              <Mail className="w-8 h-8 text-white/70" />
            </div>
          </div>

          {/* Title */}
          <h1 className="text-2xl font-bold text-white text-center mb-2">Verify Your Email</h1>
          <p className="text-white/70 text-center mb-8 text-sm">
            We sent a 6-digit code to<br />
            <span className="text-white font-medium">{email}</span>
          </p>

          {/* Code inputs */}
          <div className="flex justify-center gap-2 mb-6">
            {code.map((digit, index) => (
              <Input
                key={index}
                ref={(el) => (inputRefs.current[index] = el)}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="one-time-code"
                maxLength={6}
                value={digit}
                onChange={(e) => handleInputChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={(e) => handlePaste(e, index)}
                disabled={isLoading}
                className="w-12 h-14 text-center text-2xl font-bold bg-white/10 border-white/20 text-white rounded-xl focus:bg-white/15 focus:border-white/40 transition-all"
              />
            ))}
          </div>

          {/* Error message */}
          {error && (
            <p className="text-white font-medium text-sm text-center mb-4 bg-gradient-to-r from-[#e85d04] to-[#f7b32b] rounded-lg py-2 px-3 shadow-md">{error}</p>
          )}

          {/* Verify button */}
          <Button
            onClick={handleVerify}
            disabled={isLoading || code.join('').length !== 6}
            className="w-full h-12 bg-button-gradient hover:shadow-glow border-0 text-white font-medium rounded-xl transition-all duration-300 hover:scale-[1.02] mb-4"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Verifying...
              </>
            ) : (
              'VERIFY'
            )}
          </Button>

          {/* Resend section */}
          <div className="text-center">
            {canResend ? (
              <button
                onClick={handleResend}
                disabled={isResending}
                className="flex items-center justify-center gap-2 text-white/80 hover:text-white transition-colors mx-auto"
              >
                {isResending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                <span className="text-sm">Resend Code</span>
              </button>
            ) : (
              <p className="text-white/60 text-sm">
                Resend code in <span className="text-white font-medium">{resendCountdown}s</span>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VerifyEmail;
