import * as React from "react";
import { cn } from "@/lib/utils";

interface PasswordStrengthIndicatorProps {
  password: string;
  className?: string;
}

type StrengthLevel = "weak" | "medium" | "strong";

const getPasswordStrength = (password: string): StrengthLevel => {
  if (!password) return "weak";
  
  let score = 0;
  
  // Length checks
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  
  // Character variety checks
  if (/[a-z]/.test(password)) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^a-zA-Z0-9]/.test(password)) score += 1;
  
  if (score <= 2) return "weak";
  if (score <= 4) return "medium";
  return "strong";
};

const strengthConfig: Record<StrengthLevel, { label: string; color: string; bars: number }> = {
  weak: { label: "Weak", color: "bg-destructive", bars: 1 },
  medium: { label: "Medium", color: "bg-emerald-500", bars: 2 },
  strong: { label: "Strong", color: "bg-green-500", bars: 3 },
};

const PasswordStrengthIndicator = React.forwardRef<
  HTMLDivElement,
  PasswordStrengthIndicatorProps
>(({ password, className }, ref) => {
  const strength = getPasswordStrength(password);
  const config = strengthConfig[strength];

  if (!password) return null;

  return (
    <div ref={ref} className={cn("space-y-1.5", className)}>
      <div className="flex gap-1">
        {[1, 2, 3].map((bar) => (
          <div
            key={bar}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-all duration-300",
              bar <= config.bars ? config.color : "bg-white/20"
            )}
          />
        ))}
      </div>
      <p className={cn(
        "text-xs font-medium transition-colors",
        strength === "weak" && "text-destructive",
        strength === "medium" && "text-emerald-500",
        strength === "strong" && "text-green-500"
      )}>
        {config.label}
      </p>
    </div>
  );
});

PasswordStrengthIndicator.displayName = "PasswordStrengthIndicator";

export { PasswordStrengthIndicator, getPasswordStrength };
