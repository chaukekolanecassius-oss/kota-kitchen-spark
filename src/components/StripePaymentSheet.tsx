import { useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import { Button } from '@/components/ui/button';
import { Loader2, CreditCard, CheckCircle, XCircle } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '');

interface PaymentFormProps {
  onSuccess: () => void;
  onCancel: () => void;
  onError: (error: string) => void;
  amount: number;
}

function PaymentForm({ onSuccess, onCancel, onError, amount }: PaymentFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);
    setPaymentStatus('processing');

    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          // No return_url - we handle everything in-app
        },
        redirect: 'if_required',
      });

      if (error) {
        console.error('Payment error:', error);
        setPaymentStatus('error');
        onError(error.message || 'Payment failed');
        toast({
          title: "Payment Failed",
          description: error.message || "Something went wrong with your payment.",
          variant: "destructive",
        });
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        setPaymentStatus('success');
        toast({
          title: "Payment Successful",
          description: "Your order has been placed!",
        });
        // Small delay to show success state
        setTimeout(() => {
          onSuccess();
        }, 1500);
      } else if (paymentIntent && paymentIntent.status === 'processing') {
        toast({
          title: "Payment Processing",
          description: "Your payment is being processed.",
        });
        // Wait and check status
        setTimeout(() => {
          onSuccess();
        }, 2000);
      } else {
        setPaymentStatus('error');
        onError('Payment was not completed');
      }
    } catch (err) {
      console.error('Payment error:', err);
      setPaymentStatus('error');
      onError('An unexpected error occurred');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="p-4 bg-muted/50 rounded-lg">
        <p className="text-sm text-muted-foreground mb-2">Amount to pay</p>
        <p className="text-2xl font-bold text-primary">R{amount.toFixed(2)}</p>
      </div>

      <PaymentElement 
        options={{
          layout: 'accordion',
        }}
      />

      <div className="flex gap-3 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isProcessing}
          className="flex-1"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={!stripe || isProcessing}
          className="flex-1"
        >
          {isProcessing ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Processing...
            </>
          ) : paymentStatus === 'success' ? (
            <>
              <CheckCircle className="mr-2 h-4 w-4" />
              Paid!
            </>
          ) : (
            <>
              <CreditCard className="mr-2 h-4 w-4" />
              Pay Now
            </>
          )}
        </Button>
      </div>

      {paymentStatus === 'success' && (
        <div className="flex items-center justify-center gap-2 text-green-600 animate-pulse">
          <CheckCircle className="h-5 w-5" />
          <span>Payment successful! Redirecting...</span>
        </div>
      )}

      {paymentStatus === 'error' && (
        <div className="flex items-center justify-center gap-2 text-destructive">
          <XCircle className="h-5 w-5" />
          <span>Payment failed. Please try again.</span>
        </div>
      )}
    </form>
  );
}

interface StripePaymentSheetProps {
  clientSecret: string;
  amount: number;
  onSuccess: () => void;
  onCancel: () => void;
  onError: (error: string) => void;
}

export function StripePaymentSheet({ 
  clientSecret, 
  amount,
  onSuccess, 
  onCancel, 
  onError 
}: StripePaymentSheetProps) {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (clientSecret) {
      setIsReady(true);
    }
  }, [clientSecret]);

  if (!isReady) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const options = {
    clientSecret,
    appearance: {
      theme: 'stripe' as const,
      variables: {
        colorPrimary: '#f97316',
        colorBackground: '#ffffff',
        colorText: '#1f2937',
        colorDanger: '#ef4444',
        fontFamily: 'system-ui, sans-serif',
        borderRadius: '8px',
      },
    },
  };

  return (
    <Elements stripe={stripePromise} options={options}>
      <PaymentForm 
        onSuccess={onSuccess} 
        onCancel={onCancel} 
        onError={onError}
        amount={amount}
      />
    </Elements>
  );
}
