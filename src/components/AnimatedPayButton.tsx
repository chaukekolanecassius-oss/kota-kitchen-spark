import { CreditCard, Wallet, DollarSign, CheckCircle, Banknote } from "lucide-react";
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
        {isLoading ? "Processing..." : "Pay with Card"}
      </span>
      <div className="icon-container">
        <Wallet className="icon default-icon wallet-icon" />
        <CreditCard className="icon card-icon" />
        <Banknote className="icon payment-icon" />
        <DollarSign className="icon dollar-icon" />
        <CheckCircle className="icon check-icon" />
      </div>
    </button>
  );
};

export default AnimatedPayButton;