import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Banknote, CheckCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/cloudClient';

// South African Banks
const SA_BANKS = [
  "TymeBank",
  "FNB (First National Bank)",
  "Standard Bank",
  "ABSA",
  "Nedbank",
  "Capitec Bank",
  "African Bank",
  "Bidvest Bank",
  "Discovery Bank",
  "Investec",
  "Old Mutual",
  "Other"
];

interface VendorEFTData {
  eft_bank_name: string | null;
  eft_account_name: string | null;
  eft_account_number: string | null;
  eft_branch_code: string | null;
}

interface VendorEFTDialogProps {
  isOpen: boolean;
  onClose: () => void;
  vendorId: string;
  vendorName: string;
  currentData: VendorEFTData;
  onSuccess: () => void;
}

export function VendorEFTDialog({
  isOpen,
  onClose,
  vendorId,
  vendorName,
  currentData,
  onSuccess
}: VendorEFTDialogProps) {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [formData, setFormData] = useState({
    eft_bank_name: currentData.eft_bank_name || '',
    eft_account_name: currentData.eft_account_name || '',
    eft_account_number: currentData.eft_account_number || '',
    eft_branch_code: currentData.eft_branch_code || '',
  });

  const handleSave = async () => {
    if (!formData.eft_bank_name || !formData.eft_account_name || !formData.eft_account_number || !formData.eft_branch_code) {
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from('vendors')
        .update({
          eft_bank_name: formData.eft_bank_name.trim(),
          eft_account_name: formData.eft_account_name.trim(),
          eft_account_number: formData.eft_account_number.trim(),
          eft_branch_code: formData.eft_branch_code.trim(),
        })
        .eq('id', vendorId);

      if (error) throw error;

      setSaved(true);
      setTimeout(() => {
        onSuccess();
        onClose();
        setSaved(false);
      }, 1000);
    } catch (error) {
      console.error('Error saving EFT details:', error);
    } finally {
      setSaving(false);
    }
  };

  const isComplete = formData.eft_bank_name && formData.eft_account_name && formData.eft_account_number && formData.eft_branch_code;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Banknote className="h-5 w-5 text-primary" />
            EFT Bank Details
          </DialogTitle>
          <p className="text-sm text-muted-foreground">
            Configure EFT payment details for <span className="font-medium">{vendorName}</span>
          </p>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="eft_bank_name">Bank Name *</Label>
            <Select
              value={formData.eft_bank_name}
              onValueChange={(value) => setFormData(prev => ({ ...prev, eft_bank_name: value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a bank" />
              </SelectTrigger>
              <SelectContent>
                {SA_BANKS.map(bank => (
                  <SelectItem key={bank} value={bank}>{bank}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="eft_account_name">Account Name *</Label>
            <Input
              id="eft_account_name"
              placeholder="e.g., Kota Kings SA"
              value={formData.eft_account_name}
              onChange={(e) => setFormData(prev => ({ ...prev, eft_account_name: e.target.value }))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="eft_account_number">Account Number *</Label>
            <Input
              id="eft_account_number"
              placeholder="e.g., 51123987067"
              value={formData.eft_account_number}
              onChange={(e) => setFormData(prev => ({ ...prev, eft_account_number: e.target.value }))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="eft_branch_code">Branch Code *</Label>
            <Input
              id="eft_branch_code"
              placeholder="e.g., 678910"
              value={formData.eft_branch_code}
              onChange={(e) => setFormData(prev => ({ ...prev, eft_branch_code: e.target.value }))}
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving || !isComplete || saved}>
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : saved ? (
              <>
                <CheckCircle className="mr-2 h-4 w-4" />
                Saved!
              </>
            ) : (
              'Save EFT Details'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
