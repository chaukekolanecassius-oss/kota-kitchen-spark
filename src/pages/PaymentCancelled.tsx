import { useNavigate, useSearchParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { XCircle, Home, ShoppingCart } from "lucide-react";
import Navbar from "@/components/Navbar";

const PaymentCancelled = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const paymentId = searchParams.get("payment_id");

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      {/* Cancelled Header */}
      <div className="bg-gradient-to-r from-red-500 to-orange-500 py-12 md:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-white/20 mb-6">
            <XCircle className="h-12 w-12 text-white" />
          </div>
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-white mb-4">
            Payment Cancelled
          </h1>
          <p className="text-lg md:text-xl text-white/90 max-w-2xl mx-auto">
            Your payment was not completed. No charges were made.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8 py-12">
        <Card className="border-orange-200 bg-orange-50/50 dark:bg-orange-950/20 dark:border-orange-900">
          <CardHeader className="text-center">
            <CardTitle className="text-xl text-orange-700 dark:text-orange-400">
              Order Not Placed
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-center space-y-2">
              <p className="text-muted-foreground">
                You cancelled the payment process. Your cart items are still saved.
              </p>
              <p className="text-muted-foreground">
                You can try again anytime or choose a different payment method.
              </p>
            </div>

            {paymentId && (
              <div className="bg-background rounded-lg p-4 border">
                <p className="text-sm text-muted-foreground text-center">
                  <span className="font-medium">Reference:</span>
                  <br />
                  <code className="text-xs">{paymentId}</code>
                </p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
              <Button
                onClick={() => navigate("/order")}
                className="bg-gradient-to-r from-kota-red to-kota-yellow hover:from-kota-red/90 hover:to-kota-yellow/90 text-white"
              >
                <ShoppingCart className="h-4 w-4 mr-2" />
                Try Again
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate("/")}
              >
                <Home className="h-4 w-4 mr-2" />
                Back to Home
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PaymentCancelled;
