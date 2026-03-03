import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { CheckCircle, Copy, X, Upload, Clock, FileImage, FileText, Trash2 } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/cloudClient';
import { useAuth } from '@/hooks/useAuth';
import AnimatedClock from '@/components/AnimatedClock';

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
  onSuccess: (paymentProofUrl: string) => void;
  onCancel: () => void;
  isOpen: boolean;
  vendorEFT?: VendorEFTDetails | null;
}

const PAYMENT_WINDOW_MINUTES = 30;
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

export function EFTPaymentSheet({ 
  amount,
  orderReference,
  onSuccess, 
  onCancel,
  isOpen,
  vendorEFT
}: EFTPaymentSheetProps) {
  const { user } = useAuth();
  const [copied, setCopied] = useState<string | null>(null);
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(PAYMENT_WINDOW_MINUTES * 60);
  const [isExpired, setIsExpired] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Use vendor-specific EFT details or fall back to default
  const BANK_DETAILS = vendorEFT && vendorEFT.accountNumber 
    ? vendorEFT 
    : DEFAULT_BANK_DETAILS;

  // Countdown timer
  useEffect(() => {
    if (!isOpen) return;
    
    setTimeLeft(PAYMENT_WINDOW_MINUTES * 60);
    setIsExpired(false);
    
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          setIsExpired(true);
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const getTimerColor = () => {
    if (timeLeft <= 60) return 'text-destructive';
    if (timeLeft <= 300) return 'text-yellow-500';
    return 'text-primary';
  };

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopied(field);
    toast({
      title: "Copied!",
      description: `${field} copied to clipboard`,
    });
    setTimeout(() => setCopied(null), 2000);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      toast({
        title: "Invalid file type",
        description: "Please upload a JPG, PNG, WebP image or PDF file.",
        variant: "destructive",
      });
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      toast({
        title: "File too large",
        description: "Maximum file size is 5MB.",
        variant: "destructive",
      });
      return;
    }

    setUploadedFile(file);
    await uploadFile(file);
  };

  const uploadFile = async (file: File) => {
    if (!user) return;

    setIsUploading(true);
    try {
      const ext = file.name.split('.').pop() || 'jpg';
      const filePath = `${user.id}/${orderReference}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('payment-proofs')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Get the file URL
      const { data: urlData } = supabase.storage
        .from('payment-proofs')
        .getPublicUrl(filePath);

      // For private buckets, store the path instead
      setUploadedUrl(filePath);

      toast({
        title: "Proof uploaded!",
        description: "Your proof of payment has been uploaded successfully.",
      });
    } catch (error: any) {
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: error.message || "Failed to upload proof of payment.",
        variant: "destructive",
      });
      setUploadedFile(null);
    } finally {
      setIsUploading(false);
    }
  };

  const removeFile = () => {
    setUploadedFile(null);
    setUploadedUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleConfirmPayment = () => {
    if (!uploadedUrl || isExpired) return;
    
    setPaymentConfirmed(true);
    toast({
      title: "Order Submitted",
      description: "Your order has been placed and is pending payment verification.",
    });
    setTimeout(() => {
      onSuccess(uploadedUrl);
    }, 1500);
  };

  const handleExpiredCancel = () => {
    toast({
      title: "Payment window expired",
      description: "The 30-minute payment window has closed.",
      variant: "destructive",
    });
    onCancel();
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
        {/* Countdown Timer */}
        <div className={`rounded-xl p-4 text-center border-2 ${isExpired ? 'bg-destructive/10 border-destructive/30' : 'bg-muted/30 border-border'}`}>
          <div className="flex items-center justify-center gap-3 mb-1">
            <AnimatedClock className="scale-75" />
            <span className="text-sm font-medium text-muted-foreground">
              {isExpired ? 'Payment window expired' : 'Time remaining to complete payment'}
            </span>
          </div>
          <p className={`text-3xl font-bold font-mono ${getTimerColor()}`}>
            {formatTime(timeLeft)}
          </p>
        </div>

        {/* Expired State */}
        {isExpired && (
          <div className="bg-destructive/10 rounded-xl p-6 text-center border border-destructive/20">
            <Clock className="h-12 w-12 text-destructive mx-auto mb-3" />
            <h2 className="text-lg font-bold text-destructive mb-2">Payment Window Expired</h2>
            <p className="text-sm text-muted-foreground mb-4">
              The 30-minute payment window has closed. Please start a new order.
            </p>
            <Button onClick={handleExpiredCancel} variant="destructive">
              Close
            </Button>
          </div>
        )}

        {!isExpired && (
          <>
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
                {[
                  { label: 'Bank', value: BANK_DETAILS.bankName, field: 'Bank' },
                  { label: 'Account Name', value: BANK_DETAILS.accountName, field: 'Account Name' },
                  { label: 'Account Number', value: BANK_DETAILS.accountNumber, field: 'Account Number', mono: true },
                  { label: 'Branch Code', value: BANK_DETAILS.branchCode, field: 'Branch Code', mono: true },
                ].map(({ label, value, field, mono }) => (
                  <div key={field} className="flex justify-between items-center p-4">
                    <div>
                      <p className="text-xs text-muted-foreground">{label}</p>
                      <p className={`font-medium ${mono ? 'font-mono tracking-wider' : ''}`}>{value}</p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => copyToClipboard(value, field)} className="h-8 w-8">
                      {copied === field ? <CheckCircle className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                    </Button>
                  </div>
                ))}

                {/* Reference */}
                <div className="flex justify-between items-center p-4 bg-primary/5">
                  <div>
                    <p className="text-xs text-muted-foreground">Your Reference (Important!)</p>
                    <p className="font-bold font-mono text-primary text-lg">{orderReference}</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => copyToClipboard(orderReference, "Reference")} className="h-8 w-8">
                    {copied === "Reference" ? <CheckCircle className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>

                {/* Amount */}
                <div className="flex justify-between items-center p-4 bg-primary/5">
                  <div>
                    <p className="text-xs text-muted-foreground">Amount</p>
                    <p className="font-bold text-lg text-primary">{formatAmount(amount)}</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => copyToClipboard((amount / 100).toFixed(2), "Amount")} className="h-8 w-8">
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
                <li>Take a screenshot of your proof of payment</li>
                <li>Upload it below</li>
              </ol>
            </div>

            {/* Proof of Payment Upload */}
            <div className="bg-card rounded-xl border border-border p-4 space-y-3">
              <h3 className="font-semibold flex items-center gap-2">
                <Upload className="h-4 w-4" />
                Upload Proof of Payment
              </h3>
              <p className="text-xs text-muted-foreground">
                Upload a screenshot or PDF of your bank payment confirmation. Max 5MB.
              </p>

              {!uploadedFile ? (
                <label 
                  className="flex flex-col items-center justify-center gap-3 p-8 border-2 border-dashed border-muted-foreground/30 rounded-xl cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors"
                >
                  <div className="flex gap-2">
                    <FileImage className="h-8 w-8 text-muted-foreground" />
                    <FileText className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium">Tap to upload</p>
                    <p className="text-xs text-muted-foreground">JPG, PNG, WebP or PDF</p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    capture="environment"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg border border-border">
                  {uploadedFile.type.startsWith('image/') ? (
                    <FileImage className="h-8 w-8 text-primary shrink-0" />
                  ) : (
                    <FileText className="h-8 w-8 text-primary shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{uploadedFile.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(uploadedFile.size / 1024).toFixed(0)} KB
                      {isUploading && ' • Uploading...'}
                      {uploadedUrl && !isUploading && ' • ✓ Uploaded'}
                    </p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={removeFile} className="h-8 w-8 shrink-0">
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pb-8">
              <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
                Cancel
              </Button>
              <Button
                onClick={handleConfirmPayment}
                disabled={!uploadedUrl || isUploading || paymentConfirmed || isExpired}
                className="flex-1 bg-primary hover:bg-primary/90"
              >
                {paymentConfirmed ? (
                  <>
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Order Placed!
                  </>
                ) : isUploading ? (
                  'Uploading...'
                ) : (
                  "Place Order"
                )}
              </Button>
            </div>

            {paymentConfirmed && (
              <div className="flex items-center justify-center gap-2 text-primary animate-pulse p-4 bg-primary/10 rounded-xl mb-8">
                <CheckCircle className="h-6 w-6" />
                <span className="font-medium">Order submitted! Pending payment verification.</span>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
