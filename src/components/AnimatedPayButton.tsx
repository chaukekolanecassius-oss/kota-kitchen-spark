import { Building2, Banknote, DollarSign, CheckCircle, ArrowRightLeft } from "lucide-react";
import "./AnimatedPayButton.css";

interface AnimatedPayButtonProps {
  onClick: () => void;
  disabled?: boolean;
  isLoading?: boolean;
}

const AnimatedPayButton = ({ onClick, disabled, isLoading }: AnimatedPayButtonProps) => {
  return (
    <button
      type="button"
      className="pay-btn"
      onClick={onClick}
      disabled={disabled || isLoading}
    >
      <span className="btn-text">
        {isLoading ? "Processing..." : "Pay with EFT"}
      </span>
      <div className="icon-container">
        <Building2 className="icon default-icon wallet-icon" />
        <ArrowRightLeft className="icon card-icon" />
        <Banknote className="icon payment-icon" />
        <DollarSign className="icon dollar-icon" />
        <CheckCircle className="icon check-icon" />
      </div>
    </button>
  );
};

export default AnimatedPayButton;