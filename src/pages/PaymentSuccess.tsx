import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, Home, Receipt, Loader2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import { supabase } from "@/integrations/supabase/cloudClient";
import { useCart } from "@/context/CartContext";

const PaymentSuccess = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const paymentId = searchParams.get("payment_id");
  const sessionId = searchParams.get("session_id"); // Fallback for old Stripe flow
  const [isLoading, setIsLoading] = useState(true);
  const [paymentStatus, setPaymentStatus] = useState<string | null>(null);
  const { clearCart } = useCart();

  useEffect(() => {
    const checkPaymentStatus = async () => {
      if (paymentId) {
        try {
          // Check if payment was processed
          const { data, error } = await supabase
            .from('pending_payments')
            .select('status, order_id')
            .eq('id', paymentId)
            .single();

          if (error) {
            console.error('Error checking payment:', error);
          } else {
            setPaymentStatus(data?.status || 'pending');
          }
        } catch (err) {
          console.error('Error:', err);
        }
      }
      
      // Clear cart after successful payment
      clearCart();
      
      // Short delay for UX
      setTimeout(() => {
        setIsLoading(false);
      }, 1500);
    };

    checkPaymentStatus();
  }, [paymentId, clearCart]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center min-h-[80vh]">
          <div className="text-center">
            <Loader2 className="h-12 w-12 animate-spin text-kota-red mx-auto mb-4" />
            <p className="text-muted-foreground">Confirming your payment...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      {/* Success Header */}
      <div className="bg-gradient-to-r from-green-500 to-emerald-600 py-12 md:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-white/20 mb-6">
            <CheckCircle className="h-12 w-12 text-white" />
          </div>
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-white mb-4">
            Payment Successful!
          </h1>
          <p className="text-lg md:text-xl text-white/90 max-w-2xl mx-auto">
            Thank you for your order. We're preparing your delicious food!
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8 py-12">
        <Card className="border-green-200 bg-green-50/50 dark:bg-green-950/20 dark:border-green-900">
          <CardHeader className="text-center">
            <CardTitle className="text-xl text-green-700 dark:text-green-400">
              Order Confirmed
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-center space-y-2">
              <p className="text-muted-foreground">
                Your payment has been processed successfully via PayFast.
              </p>
              <p className="text-muted-foreground">
                You will receive a notification when your order is ready.
              </p>
            </div>

            {(paymentId || sessionId) && (
              <div className="bg-background rounded-lg p-4 border">
                <p className="text-sm text-muted-foreground text-center">
                  <span className="font-medium">Reference:</span>
                  <br />
                  <code className="text-xs">{paymentId || sessionId}</code>
                </p>
              </div>
            )}

            {paymentStatus && paymentStatus !== 'completed' && (
              <div className="bg-yellow-50 dark:bg-yellow-950/20 rounded-lg p-4 border border-yellow-200 dark:border-yellow-900">
                <p className="text-sm text-yellow-700 dark:text-yellow-400 text-center">
                  Payment status: {paymentStatus}. Your order will be processed shortly.
                </p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
              <Button
                onClick={() => navigate("/")}
                className="bg-gradient-to-r from-kota-red to-kota-yellow hover:from-kota-red/90 hover:to-kota-yellow/90 text-white"
              >
                <Home className="h-4 w-4 mr-2" />
                Back to Home
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate("/receipts")}
              >
                <Receipt className="h-4 w-4 mr-2" />
                View Orders
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PaymentSuccess;
