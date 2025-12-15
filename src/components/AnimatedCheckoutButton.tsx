import React, { useState, useRef, useEffect } from 'react';
import './AnimatedCheckoutButton.css';

interface AnimatedCheckoutButtonProps {
  onClick: () => void;
  disabled?: boolean;
}

const AnimatedCheckoutButton: React.FC<AnimatedCheckoutButtonProps> = ({ onClick, disabled }) => {
  const [processing, setProcessing] = useState(false);
  const [reverting, setReverting] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleClick = () => {
    if (processing || disabled) return;
    
    setProcessing(true);
    setReverting(false);

    // Trigger navigation after animation completes
    timeoutRef.current = setTimeout(() => {
      onClick();
      // Reset state after navigation
      setTimeout(() => {
        setProcessing(false);
        setReverting(false);
      }, 100);
    }, 7500);
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const getClassName = () => {
    let className = 'checkout-btn';
    if (processing) className += ' s--processing';
    if (reverting) className += ' s--reverting';
    if (disabled) className += ' opacity-50 cursor-not-allowed';
    return className;
  };

  return (
    <button
      ref={buttonRef}
      className={getClassName()}
      onClick={handleClick}
      disabled={disabled || processing}
    >
      <div className="checkout-btn__drone-cont checkout-btn__drone-cont--takeoff">
        <div className="checkout-btn__drone-cont checkout-btn__drone-cont--shift-x">
          <div className="checkout-btn__drone-cont checkout-btn__drone-cont--landing">
            <svg viewBox="0 0 136 112" className="checkout-btn__drone">
              <g className="checkout-btn__drone-leaving">
                <path className="checkout-btn__drone-arm" d="M52,46 c0,0 -15,5 -15,20 l15,10" />
                <path className="checkout-btn__drone-arm checkout-btn__drone-arm--2" d="M52,46 c0,0 -15,5 -15,20 l15,10" />
                <path className="checkout-btn__drone-yellow" d="M28,36 l20,0 a20,9 0,0,1 40,0 l20,0 l0,8 l-10,0 c-10,0 -15,0 -23,10 l-14,0 c-10,-10 -15,-10 -23,-10 l-10,0z" />
                <path className="checkout-btn__drone-green" d="M16,12 a10,10 0,0,1 20,0 l-10,50z" />
                <path className="checkout-btn__drone-green" d="M100,12 a10,10 0,0,1 20,0 l-10,50z" />
                <path className="checkout-btn__drone-yellow" d="M9,8 l34,0 a8,8 0,0,1 0,16 l-34,0 a8,8 0,0,1 0,-16z" />
                <path className="checkout-btn__drone-yellow" d="M93,8 l34,0 a8,8 0,0,1 0,16 l-34,0 a8,8 0,0,1 0,-16z" />
              </g>
              <path className="checkout-btn__drone-package checkout-btn__drone-green" d="M50,70 l36,0 l-4,45 l-28,0z" />
            </svg>
          </div>
        </div>
      </div>
      <div className="checkout-btn__circle">
        <div className="checkout-btn__circle-inner">
          <svg viewBox="0 0 16 20" className="checkout-btn__circle-package">
            <path d="M0,0 16,0 13,20 3,20z" />
          </svg>
          <div className="checkout-btn__circle-grabbers"></div>
        </div>
        <svg viewBox="0 0 40 40" className="checkout-btn__circle-progress">
          <path className="checkout-btn__circle-progress-line" d="M20,0 a20,20 0 0,1 0,40 a20,20 0 0,1 0,-40" />
          <path className="checkout-btn__circle-progress-checkmark" d="M14,19 19,24 29,14" />
        </svg>
      </div>
      <div className="checkout-btn__text-fields">
        <div className="checkout-btn__text checkout-btn__text--step-0">Proceed to Checkout</div>
        <div className="checkout-btn__text checkout-btn__text--step-1">
          Opening Order
          <span className="checkout-btn__text-dots"><span>.</span></span>
        </div>
        <div className="checkout-btn__text checkout-btn__text--step-2">
          Just a moment
          <span className="checkout-btn__text-dots"><span>.</span></span>
        </div>
        <div className="checkout-btn__text checkout-btn__text--step-3">It's Almost There</div>
        <div className="checkout-btn__text checkout-btn__text--step-4">Ready</div>
      </div>
      <div className="checkout-btn__revert-line"></div>
    </button>
  );
};

export default AnimatedCheckoutButton;
