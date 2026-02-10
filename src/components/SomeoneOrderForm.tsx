import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Users } from "lucide-react";

export interface SomeoneOrderInfo {
  recipientName: string;
  recipientPhone: string;
  deliveryAddress: string;
}

interface SomeoneOrderFormProps {
  someoneInfo: SomeoneOrderInfo;
  onChange: (info: SomeoneOrderInfo) => void;
}

export const SomeoneOrderForm = ({ someoneInfo, onChange }: SomeoneOrderFormProps) => {
  const phoneDigits = someoneInfo.recipientPhone.replace(/\D/g, '');
  const phoneError = phoneDigits.length > 0 && phoneDigits.length !== 9 
    ? "Enter 9 digits after +27" 
    : "";

  const handlePhoneChange = (value: string) => {
    let digits = value.replace(/\D/g, '');
    if (digits.startsWith('0')) digits = digits.slice(1);
    digits = digits.slice(0, 9);
    let formatted = digits;
    if (digits.length > 2) {
      formatted = digits.slice(0, 2) + '-' + digits.slice(2);
    }
    if (digits.length > 5) {
      formatted = digits.slice(0, 2) + '-' + digits.slice(2, 5) + '-' + digits.slice(5);
    }
    onChange({ ...someoneInfo, recipientPhone: formatted });
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center gap-2 mb-4">
          <Users className="h-5 w-5 text-primary" />
          <h3 className="text-sm font-medium text-muted-foreground">Recipient Details</h3>
        </div>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="recipient-name">Recipient Name *</Label>
            <Input
              id="recipient-name"
              value={someoneInfo.recipientName}
              onChange={(e) => onChange({ ...someoneInfo, recipientName: e.target.value.slice(0, 100) })}
              placeholder="Enter recipient's name"
              className="min-h-[44px]"
              maxLength={100}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="recipient-phone">Recipient Phone *</Label>
            <div className="relative">
              <Input
                id="recipient-phone"
                type="tel"
                value={someoneInfo.recipientPhone}
                onChange={(e) => handlePhoneChange(e.target.value)}
                placeholder="XX-XXX-XXXX"
                className="min-h-[44px] pl-12"
                maxLength={11}
                required
              />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">+27</span>
            </div>
            {phoneError && (
              <p className="text-sm text-destructive mt-1">{phoneError}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="recipient-address">Delivery Address *</Label>
            <Textarea
              id="recipient-address"
              value={someoneInfo.deliveryAddress}
              onChange={(e) => onChange({ ...someoneInfo, deliveryAddress: e.target.value.slice(0, 300) })}
              placeholder="Enter recipient's delivery address"
              rows={2}
              className="min-h-[88px] resize-none"
              maxLength={300}
              required
            />
          </div>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Delivery is required when ordering for someone else. All payment methods are available.
        </p>
      </CardContent>
    </Card>
  );
};

export default SomeoneOrderForm;
