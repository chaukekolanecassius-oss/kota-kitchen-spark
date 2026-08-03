import { useState, useRef, useEffect } from "react";
import "./AnimatedOrderButton.css";

interface AnimatedOrderButtonProps {
  onClick: () => void;
  disabled?: boolean;
}

const ANIMATION_MS = 5000;

const AnimatedOrderButton = ({ onClick, disabled = false }: AnimatedOrderButtonProps) => {
  const [isAnimating, setIsAnimating] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
  }, []);

  const handleClick = () => {
    if (isAnimating || disabled) return;
    setIsAnimating(true);

    // Let the truck animation play through fully before submitting,
    // since submitting unmounts/replaces this button.
    timeoutRef.current = setTimeout(() => {
      onClick();
      setIsAnimating(false);
    }, ANIMATION_MS);
  };


  return (
    <button 
      className={`order-button ${isAnimating ? 'animate' : ''}`}
      onClick={handleClick}
      disabled={disabled || isAnimating}
      type="submit"
    >
      <span className="default">Complete Order</span>
      <span className="success">
        Order Placed
        <svg viewBox="0 0 12 10">
          <polyline points="1.5 6 4.5 9 10.5 1"></polyline>
        </svg>
      </span>
      <div className="box"></div>
      <div className="truck">
        <div className="back"></div>
        <div className="front">
          <div className="window"></div>
        </div>
        <div className="light top"></div>
        <div className="light bottom"></div>
      </div>
      <div className="lines"></div>
    </button>
  );
};

export default AnimatedOrderButton;