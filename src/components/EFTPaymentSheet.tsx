import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CheckCircle, Copy, X } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { Checkbox } from '@/components/ui/checkbox';

// Default EFT Bank Details (fallback)
const DEFAULT_BANK_DETAILS = {
  bankName: "TymeBank",
  accountName: "Kota Kings SA",
  accountNumber: "51123987067",
  branchCode: "678910",
};

export interface VendorEFTDetails {
  bankName: string;
  accountName: string;
  accountNumber: string;
  branchCode: string;
}

interface EFTPaymentSheetProps {
  amount: number;
  orderReference: string;
  onSuccess: () => void;
  onCancel: () => void;
  isOpen: boolean;
  vendorEFT?: VendorEFTDetails | null;
}

export function EFTPaymentSheet({ 
  amount,
  orderReference,
  onSuccess, 
  onCancel,
  isOpen,
  vendorEFT
}: EFTPaymentSheetProps) {
  const [copied, setCopied] = useState<string | null>(null);
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [paymentMade, setPaymentMade] = useState(false);

  // Use vendor-specific EFT details or fall back to default
  const BANK_DETAILS = vendorEFT && vendorEFT.accountNumber 
    ? vendorEFT 
    : DEFAULT_BANK_DETAILS;

  if (!isOpen) return null;

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopied(field);
    toast({
      title: "Copied!",
      description: `${field} copied to clipboard`,
    });
    setTimeout(() => setCopied(null), 2000);
  };

  const handleConfirmPayment = () => {
    setPaymentConfirmed(true);
    toast({
      title: "Order Submitted",
      description: "Your order has been placed. Thank you for your payment!",
    });
    setTimeout(() => {
      onSuccess();
    }, 1500);
  };

  const formatAmount = (cents: number) => {
    return `R${(cents / 100).toFixed(2)}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-background overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 bg-background border-b border-border z-10">
        <div className="flex items-center justify-between p-4 max-w-lg mx-auto">
          <h1 className="text-xl font-bold">EFT Payment</h1>
          <button 
            onClick={onCancel}
            className="p-2 hover:bg-muted rounded-full transition-colors"
            aria-label="Close payment"
          >
            <X className="h-6 w-6" />
          </button>
        </div>
      </div>

      <div className="max-w-lg mx-auto p-4 space-y-6">
        {/* Amount Card */}
        <div className="bg-primary/10 rounded-xl p-6 text-center border border-primary/20">
          <p className="text-sm text-muted-foreground mb-1">Amount Due</p>
          <p className="text-4xl font-bold text-primary">{formatAmount(amount)}</p>
        </div>

        {/* Bank Details Card */}
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="bg-muted/50 px-4 py-3 border-b border-border">
            <h2 className="font-semibold">Bank Details</h2>
          </div>
          
          <div className="divide-y divide-border">
            {/* Bank Name */}
            <div className="flex justify-between items-center p-4">
              <div>
                <p className="text-xs text-muted-foreground">Bank</p>
                <p className="font-medium">{BANK_DETAILS.bankName}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => copyToClipboard(BANK_DETAILS.bankName, "Bank")}
                className="h-8 w-8"
              >
                {copied === "Bank" ? <CheckCircle className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>

            {/* Account Name */}
            <div className="flex justify-between items-center p-4">
              <div>
                <p className="text-xs text-muted-foreground">Account Name</p>
                <p className="font-medium">{BANK_DETAILS.accountName}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => copyToClipboard(BANK_DETAILS.accountName, "Account Name")}
                className="h-8 w-8"
              >
                {copied === "Account Name" ? <CheckCircle className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>

            {/* Account Number */}
            <div className="flex justify-between items-center p-4">
              <div>
                <p className="text-xs text-muted-foreground">Account Number</p>
                <p className="font-medium font-mono tracking-wider">{BANK_DETAILS.accountNumber}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => copyToClipboard(BANK_DETAILS.accountNumber, "Account Number")}
                className="h-8 w-8"
              >
                {copied === "Account Number" ? <CheckCircle className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>

            {/* Branch Code */}
            <div className="flex justify-between items-center p-4">
              <div>
                <p className="text-xs text-muted-foreground">Branch Code</p>
                <p className="font-medium font-mono">{BANK_DETAILS.branchCode}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => copyToClipboard(BANK_DETAILS.branchCode, "Branch Code")}
                className="h-8 w-8"
              >
                {copied === "Branch Code" ? <CheckCircle className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>

            {/* Reference - Highlighted */}
            <div className="flex justify-between items-center p-4 bg-primary/5">
              <div>
                <p className="text-xs text-muted-foreground">Your Reference (Important!)</p>
                <p className="font-bold font-mono text-primary text-lg">{orderReference}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => copyToClipboard(orderReference, "Reference")}
                className="h-8 w-8"
              >
                {copied === "Reference" ? <CheckCircle className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>

            {/* Amount */}
            <div className="flex justify-between items-center p-4 bg-primary/5">
              <div>
                <p className="text-xs text-muted-foreground">Amount</p>
                <p className="font-bold text-lg text-primary">{formatAmount(amount)}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => copyToClipboard((amount / 100).toFixed(2), "Amount")}
                className="h-8 w-8"
              >
                {copied === "Amount" ? <CheckCircle className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-muted/30 rounded-xl p-4 border border-border">
          <h3 className="font-semibold mb-2">How to Pay</h3>
          <ol className="text-sm text-muted-foreground space-y-2 list-decimal list-inside">
            <li>Open your banking app</li>
            <li>Add Kota Kings SA as a beneficiary</li>
            <li>Use the reference: <span className="font-mono font-bold text-foreground">{orderReference}</span></li>
            <li>Transfer <span className="font-bold text-foreground">{formatAmount(amount)}</span></li>
            <li>Confirm below once payment is made</li>
          </ol>
        </div>

        {/* Payment Confirmation Checkbox */}
        <div className="flex items-start space-x-3 p-4 bg-card rounded-xl border border-border">
          <Checkbox 
            id="paymentMade" 
            checked={paymentMade}
            onCheckedChange={(checked) => setPaymentMade(checked === true)}
            className="mt-0.5"
          />
          <label 
            htmlFor="paymentMade" 
            className="text-sm font-medium cursor-pointer leading-relaxed"
          >
            I confirm that I have made the EFT payment of {formatAmount(amount)} using reference <span className="font-mono font-bold">{orderReference}</span>
          </label>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pb-8">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirmPayment}
            disabled={!paymentMade || paymentConfirmed}
            className="flex-1 bg-primary hover:bg-primary/90"
          >
            {paymentConfirmed ? (
              <>
                <CheckCircle className="mr-2 h-4 w-4" />
                Order Placed!
              </>
            ) : (
              "Place Order"
            )}
          </Button>
        </div>

        {paymentConfirmed && (
          <div className="flex items-center justify-center gap-2 text-primary animate-pulse p-4 bg-primary/10 rounded-xl mb-8">
            <CheckCircle className="h-6 w-6" />
            <span className="font-medium">Order confirmed! Thank you.</span>
          </div>
        )}
      </div>
    </div>
  );
}
