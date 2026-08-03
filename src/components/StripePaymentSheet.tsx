import { useState, useEffect } from 'react';
import { loadStripe, Stripe, StripeElementsOptions } from '@stripe/stripe-js';
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import { Button } from '@/components/ui/button';
import { Loader2, CreditCard, CheckCircle, XCircle, X } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/cloudClient';
import AnimatedCreditCard from './AnimatedCreditCard';

// Store stripe promise globally to avoid recreating
let stripePromise: Promise<Stripe | null> | null = null;
let stripeKeyFetched = false;

async function getStripePromise(): Promise<Stripe | null> {
  // First try environment variable
  const envKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
  if (envKey) {
    console.log('[StripePaymentSheet] Using env publishable key');
    return loadStripe(envKey);
  }

  // Fallback: fetch from edge function
  if (!stripeKeyFetched) {
    stripeKeyFetched = true;
    try {
      console.log('[StripePaymentSheet] Fetching publishable key from edge function...');
      const { data, error } = await supabase.functions.invoke('get-stripe-config');
      if (error) {
        console.error('[StripePaymentSheet] Error fetching config:', error);
        return null;
      }
      if (data?.publishableKey) {
        console.log('[StripePaymentSheet] Got publishable key from edge function');
        stripePromise = loadStripe(data.publishableKey);
        return stripePromise;
      }
    } catch (err) {
      console.error('[StripePaymentSheet] Error:', err);
    }
  }

  return stripePromise;
}

interface PaymentFormProps {
  onSuccess: () => void;
  onCancel: () => void;
  onError: (error: string) => void;
  amount: number;
  cardholderName: string;
  onCardholderNameChange: (name: string) => void;
  onCardBrandChange: (brand: string) => void;
}

function PaymentForm({ onSuccess, onCancel, onError, amount, cardholderName, onCardholderNameChange, onCardBrandChange }: PaymentFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [isElementsReady, setIsElementsReady] = useState(false);

  useEffect(() => {
    console.log('[PaymentForm] Stripe loaded:', !!stripe);
    console.log('[PaymentForm] Elements loaded:', !!elements);
  }, [stripe, elements]);

  const handlePaymentElementChange = (event: any) => {
    // Detect card brand from the payment element change event
    if (event.value?.type === 'card' && event.value?.card?.brand) {
      onCardBrandChange(event.value.card.brand);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('[PaymentForm] Form submitted');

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
      {/* Cardholder Name Input */}
      <div className="space-y-2">
        <label htmlFor="cardholder-name" className="text-sm font-medium text-foreground">
          Cardholder Name
        </label>
        <input
          id="cardholder-name"
          type="text"
          value={cardholderName}
          onChange={(e) => onCardholderNameChange(e.target.value.toUpperCase())}
          placeholder="JOHN DOE"
          maxLength={25}
          className="w-full px-3 py-3 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
        />
      </div>

      <div className="min-h-[200px]">
        <PaymentElement 
          options={{
            layout: 'tabs',
          }}
          onReady={() => setIsElementsReady(true)}
          onChange={handlePaymentElementChange}
        />
      </div>

      {!isElementsReady && (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-2 text-muted-foreground">Loading payment form...</span>
        </div>
      )}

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
          disabled={!stripe || !elements || isProcessing || !isElementsReady}
          className="flex-1 bg-primary hover:bg-primary/90"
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
              Pay R{(amount / 100).toFixed(2)}
            </>
          )}
        </Button>
      </div>

      {paymentStatus === 'success' && (
        <div className="flex items-center justify-center gap-2 text-green-600 animate-pulse p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
          <CheckCircle className="h-6 w-6" />
          <span className="font-medium">Payment successful! Redirecting...</span>
        </div>
      )}

      {paymentStatus === 'error' && (
        <div className="flex items-center justify-center gap-2 text-destructive p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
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
  isOpen: boolean;
}

export function StripePaymentSheet({ 
  clientSecret, 
  amount,
  onSuccess, 
  onCancel, 
  onError,
  isOpen
}: StripePaymentSheetProps) {
  const [isReady, setIsReady] = useState(false);
  const [stripeInstance, setStripeInstance] = useState<Stripe | null>(null);
  const [isLoadingStripe, setIsLoadingStripe] = useState(true);
  const [stripeError, setStripeError] = useState(false);
  const [cardholderName, setCardholderName] = useState('');
  const [cardBrand, setCardBrand] = useState('unknown');

  // Load Stripe when component opens
  useEffect(() => {
    if (isOpen && !stripeInstance && !stripeError) {
      setIsLoadingStripe(true);
      getStripePromise()
        .then((stripe) => {
          if (stripe) {
            setStripeInstance(stripe);
            console.log('[StripePaymentSheet] Stripe loaded successfully');
          } else {
            setStripeError(true);
            console.error('[StripePaymentSheet] Failed to load Stripe');
          }
        })
        .catch((err) => {
          console.error('[StripePaymentSheet] Error loading Stripe:', err);
          setStripeError(true);
        })
        .finally(() => {
          setIsLoadingStripe(false);
        });
    }
  }, [isOpen, stripeInstance, stripeError]);

  useEffect(() => {
    if (clientSecret && isOpen && stripeInstance) {
      setIsReady(true);
    } else {
      setIsReady(false);
    }
  }, [clientSecret, isOpen, stripeInstance]);

  useEffect(() => {
    console.log('[StripePaymentSheet] isOpen:', isOpen, 'isReady:', isReady, 'clientSecret exists:', !!clientSecret, 'stripeInstance:', !!stripeInstance);
  }, [isOpen, isReady, clientSecret, stripeInstance]);

  if (!isOpen) return null;

  // Loading Stripe
  if (isLoadingStripe) {
    return (
      <div className="fixed inset-0 z-50 bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <p className="text-lg text-muted-foreground">Loading payment system...</p>
        </div>
      </div>
    );
  }

  // Check if Stripe is properly configured
  if (stripeError || !stripeInstance) {
    console.error('[StripePaymentSheet] Stripe publishable key is missing!');
    return (
      <div className="fixed inset-0 z-50 bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4 p-8 text-center max-w-md">
          <XCircle className="h-16 w-16 text-destructive" />
          <h2 className="text-xl font-bold text-destructive">Payment Configuration Error</h2>
          <p className="text-muted-foreground">Stripe is not properly configured. Please contact support.</p>
          <Button onClick={onCancel} variant="outline">Go Back</Button>
        </div>
      </div>
    );
  }

  if (!isReady || !clientSecret) {
    return (
      <div className="fixed inset-0 z-50 bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <p className="text-lg text-muted-foreground">Preparing payment...</p>
        </div>
      </div>
    );
  }

  const options: StripeElementsOptions = {
    clientSecret,
    appearance: {
      theme: 'stripe',
      variables: {
        colorPrimary: '#f97316',
        colorBackground: '#ffffff',
        colorText: '#1f2937',
        colorDanger: '#ef4444',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        borderRadius: '12px',
        spacingUnit: '4px',
      },
      rules: {
        '.Input': {
          border: '1px solid #e5e7eb',
          boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        },
        '.Input:focus': {
          border: '2px solid #f97316',
          boxShadow: '0 0 0 1px #f97316',
        },
        '.Label': {
          fontWeight: '500',
        },
      },
    },
  };

  return (
    <div className="fixed inset-0 z-50 bg-background overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 bg-background border-b border-border z-10">
        <div className="flex items-center justify-between p-4 max-w-lg mx-auto">
          <h1 className="text-xl font-bold">Payment Information</h1>
          <button 
            onClick={onCancel}
            className="p-2 hover:bg-muted rounded-full transition-colors"
            aria-label="Close payment"
          >
            <X className="h-6 w-6" />
          </button>
        </div>
      </div>

      {/* Amount Display */}
      <div className="max-w-lg mx-auto px-4 pt-4">
        <div className="p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg border border-emerald-200 dark:border-emerald-800 text-center">
          <p className="text-sm text-muted-foreground mb-1">Amount to pay</p>
          <p className="text-3xl font-bold text-primary">R{(amount / 100).toFixed(2)}</p>
        </div>
      </div>

      {/* Animated Credit Card Visual */}
      <div className="max-w-lg mx-auto px-4 pt-2 pb-4">
        <AnimatedCreditCard name={cardholderName} cardBrand={cardBrand} />
      </div>

      {/* Payment Form */}
      <div className="max-w-lg mx-auto p-4 pb-8">
        <Elements stripe={stripeInstance} options={options}>
          <PaymentForm 
            onSuccess={onSuccess} 
            onCancel={onCancel} 
            onError={onError}
            amount={amount}
            cardholderName={cardholderName}
            onCardholderNameChange={setCardholderName}
            onCardBrandChange={setCardBrand}
          />
        </Elements>
      </div>
    </div>
  );
}
