import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CheckCircle, Copy, X, Building2 } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import AnimatedCreditCard from './AnimatedCreditCard';

interface EFTPaymentSheetProps {
  amount: number;
  orderReference: string;
  onSuccess: () => void;
  onCancel: () => void;
  isOpen: boolean;
}

// EFT Bank Details
const BANK_DETAILS = {
  bankName: "TymeBank",
  accountName: "Kota Kings",
  accountNumber: "51123987067",
  branchCode: "678910",
  accountType: "Savings",
  reference: "", // Will be set dynamically
};

// List of popular South African banks for reference
const SA_BANKS = [
  { name: "TymeBank", code: "678910" },
  { name: "FNB (First National Bank)", code: "250655" },
  { name: "Standard Bank", code: "051001" },
  { name: "ABSA", code: "632005" },
  { name: "Nedbank", code: "198765" },
  { name: "Capitec Bank", code: "470010" },
];

export function EFTPaymentSheet({ 
  amount,
  orderReference,
  onSuccess, 
  onCancel,
  isOpen
}: EFTPaymentSheetProps) {
  const [copied, setCopied] = useState<string | null>(null);
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);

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
      description: "Your order has been placed. Please complete the EFT payment.",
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
          <h1 className="text-xl font-bold">EFT Payment Details</h1>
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
        <div className="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800 text-center">
          <p className="text-sm text-muted-foreground mb-1">Amount to pay</p>
          <p className="text-3xl font-bold text-primary">{formatAmount(amount)}</p>
        </div>
      </div>

      {/* Animated Visual - Using the same animated card for consistency */}
      <div className="max-w-lg mx-auto px-4 pt-2 pb-4">
        <AnimatedCreditCard name="EFT TRANSFER" cardBrand="eft" />
      </div>

      {/* Bank Details */}
      <div className="max-w-lg mx-auto p-4 pb-8 space-y-4">
        <div className="bg-muted/50 rounded-lg p-4 space-y-3">
          <div className="flex items-center gap-2 mb-4">
            <Building2 className="h-5 w-5 text-primary" />
            <h2 className="font-semibold text-lg">Bank Details</h2>
          </div>

          {/* Bank Name */}
          <div className="flex justify-between items-center p-3 bg-background rounded-lg border border-border">
            <div>
              <p className="text-xs text-muted-foreground">Bank</p>
              <p className="font-medium">{BANK_DETAILS.bankName}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => copyToClipboard(BANK_DETAILS.bankName, "Bank name")}
            >
              {copied === "Bank name" ? <CheckCircle className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>

          {/* Account Name */}
          <div className="flex justify-between items-center p-3 bg-background rounded-lg border border-border">
            <div>
              <p className="text-xs text-muted-foreground">Account Name</p>
              <p className="font-medium">{BANK_DETAILS.accountName}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => copyToClipboard(BANK_DETAILS.accountName, "Account name")}
            >
              {copied === "Account name" ? <CheckCircle className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>

          {/* Account Number */}
          <div className="flex justify-between items-center p-3 bg-background rounded-lg border border-border">
            <div>
              <p className="text-xs text-muted-foreground">Account Number</p>
              <p className="font-medium font-mono">{BANK_DETAILS.accountNumber}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => copyToClipboard(BANK_DETAILS.accountNumber, "Account number")}
            >
              {copied === "Account number" ? <CheckCircle className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>

          {/* Branch Code */}
          <div className="flex justify-between items-center p-3 bg-background rounded-lg border border-border">
            <div>
              <p className="text-xs text-muted-foreground">Branch Code</p>
              <p className="font-medium font-mono">{BANK_DETAILS.branchCode}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => copyToClipboard(BANK_DETAILS.branchCode, "Branch code")}
            >
              {copied === "Branch code" ? <CheckCircle className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>

          {/* Account Type */}
          <div className="flex justify-between items-center p-3 bg-background rounded-lg border border-border">
            <div>
              <p className="text-xs text-muted-foreground">Account Type</p>
              <p className="font-medium">{BANK_DETAILS.accountType}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => copyToClipboard(BANK_DETAILS.accountType, "Account type")}
            >
              {copied === "Account type" ? <CheckCircle className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>

          {/* Payment Reference */}
          <div className="flex justify-between items-center p-3 bg-primary/10 rounded-lg border-2 border-primary">
            <div>
              <p className="text-xs text-muted-foreground">Payment Reference (Important!)</p>
              <p className="font-bold font-mono text-primary">{orderReference}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => copyToClipboard(orderReference, "Reference")}
            >
              {copied === "Reference" ? <CheckCircle className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>

          {/* Amount */}
          <div className="flex justify-between items-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
            <div>
              <p className="text-xs text-muted-foreground">Amount</p>
              <p className="font-bold text-lg text-green-600 dark:text-green-400">{formatAmount(amount)}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => copyToClipboard((amount / 100).toFixed(2), "Amount")}
            >
              {copied === "Amount" ? <CheckCircle className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-4 border border-amber-200 dark:border-amber-800">
          <h3 className="font-semibold text-amber-800 dark:text-amber-200 mb-2">Important Instructions</h3>
          <ul className="text-sm text-amber-700 dark:text-amber-300 space-y-1">
            <li>• Use the reference number exactly as shown above</li>
            <li>• Payment must be received before order is prepared</li>
            <li>• Send proof of payment via WhatsApp for faster processing</li>
            <li>• EFT payments may take 1-2 hours to reflect</li>
          </ul>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4">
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
            disabled={paymentConfirmed}
            className="flex-1 bg-primary hover:bg-primary/90"
          >
            {paymentConfirmed ? (
              <>
                <CheckCircle className="mr-2 h-4 w-4" />
                Order Placed!
              </>
            ) : (
              "Confirm & Place Order"
            )}
          </Button>
        </div>

        {paymentConfirmed && (
          <div className="flex items-center justify-center gap-2 text-green-600 animate-pulse p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <CheckCircle className="h-6 w-6" />
            <span className="font-medium">Order placed! Complete your EFT payment.</span>
          </div>
        )}
      </div>
    </div>
  );
}
