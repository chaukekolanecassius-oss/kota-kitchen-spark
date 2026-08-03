import { Card, CardContent } from "@/components/ui/card";
import { User, Users, GraduationCap, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

export type OrderType = 'myself' | 'someone' | 'child';

interface OrderTypeSelectorProps {
  orderType: OrderType;
  onOrderTypeChange: (type: OrderType) => void;
  vendorDeliveryAvailable: boolean | null;
}

export const OrderTypeSelector = ({ 
  orderType, 
  onOrderTypeChange, 
  vendorDeliveryAvailable 
}: OrderTypeSelectorProps) => {
  const isChildOrderDisabled = vendorDeliveryAvailable === false;
  const isSomeoneOrderDisabled = vendorDeliveryAvailable === false;

  return (
    <Card>
      <CardContent className="pt-6">
        <h3 className="text-sm font-medium mb-3 text-muted-foreground">Who is this order for?</h3>
        <div className="grid grid-cols-3 gap-3">
          {/* Order for Myself */}
          <button
            type="button"
            onClick={() => onOrderTypeChange('myself')}
            className={cn(
              "relative flex flex-col items-center justify-center gap-2 p-4 rounded-lg border-2 transition-all duration-200",
              orderType === 'myself'
                ? "border-primary bg-primary/10 shadow-sm"
                : "border-border hover:border-primary/50 hover:bg-muted/50"
            )}
          >
            <User className={cn(
              "h-6 w-6 transition-colors",
              orderType === 'myself' ? "text-primary" : "text-muted-foreground"
            )} />
            <span className={cn(
              "text-sm font-medium transition-colors",
              orderType === 'myself' ? "text-primary" : "text-foreground"
            )}>
              For Myself
            </span>
            {orderType === 'myself' && (
              <div className="absolute top-2 right-2 h-2 w-2 rounded-full bg-primary" />
            )}
          </button>

          {/* Order for Someone */}
          <button
            type="button"
            onClick={() => !isSomeoneOrderDisabled && onOrderTypeChange('someone')}
            disabled={isSomeoneOrderDisabled}
            className={cn(
              "relative flex flex-col items-center justify-center gap-2 p-4 rounded-lg border-2 transition-all duration-200",
              isSomeoneOrderDisabled && "opacity-50 cursor-not-allowed",
              orderType === 'someone'
                ? "border-primary bg-primary/10 shadow-sm"
                : "border-border hover:border-primary/50 hover:bg-muted/50"
            )}
          >
            <Users className={cn(
              "h-6 w-6 transition-colors",
              orderType === 'someone' ? "text-primary" : "text-muted-foreground"
            )} />
            <span className={cn(
              "text-sm font-medium transition-colors",
              orderType === 'someone' ? "text-primary" : "text-foreground"
            )}>
              For Someone
            </span>
            {orderType === 'someone' && (
              <div className="absolute top-2 right-2 h-2 w-2 rounded-full bg-primary" />
            )}
          </button>

          {/* Order for Child */}
          <button
            type="button"
            onClick={() => !isChildOrderDisabled && onOrderTypeChange('child')}
            disabled={isChildOrderDisabled}
            className={cn(
              "relative flex flex-col items-center justify-center gap-2 p-4 rounded-lg border-2 transition-all duration-200",
              isChildOrderDisabled && "opacity-50 cursor-not-allowed",
              orderType === 'child'
                ? "border-primary bg-primary/10 shadow-sm"
                : "border-border hover:border-primary/50 hover:bg-muted/50"
            )}
          >
            <GraduationCap className={cn(
              "h-6 w-6 transition-colors",
              orderType === 'child' ? "text-primary" : "text-muted-foreground"
            )} />
            <span className={cn(
              "text-sm font-medium transition-colors",
              orderType === 'child' ? "text-primary" : "text-foreground"
            )}>
              For Child
            </span>
            {orderType === 'child' && (
              <div className="absolute top-2 right-2 h-2 w-2 rounded-full bg-primary" />
            )}
          </button>
        </div>

        {/* Warning if delivery not available */}
        {isChildOrderDisabled && (
          <div className="mt-3 flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-sm">
            <AlertTriangle className="h-4 w-4 flex-shrink-0" />
            <span>School and recipient orders require delivery, which is not available at this store.</span>
          </div>
        )}

        {/* Info message when someone order selected */}
        {orderType === 'someone' && !isSomeoneOrderDisabled && (
          <p className="mt-3 text-sm text-muted-foreground">
            Delivery is required when ordering for someone else.
          </p>
        )}

        {/* Info message when child order selected */}
        {orderType === 'child' && !isChildOrderDisabled && (
          <p className="mt-3 text-sm text-muted-foreground">
            School orders require card/EFT payment and delivery only.
          </p>
        )}
      </CardContent>
    </Card>
  );
};

export default OrderTypeSelector;
