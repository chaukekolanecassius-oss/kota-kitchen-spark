import React from 'react';
import './AnimatedGlowButton.css';

interface AnimatedGlowButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  variant?: 'primary' | 'secondary';
}

const AnimatedGlowButton: React.FC<AnimatedGlowButtonProps> = ({ 
  children, 
  onClick, 
  className = "",
  variant = 'primary'
}) => {
  return (
    <button className={`glow-button ${variant} ${className}`} onClick={onClick}>
      <span>{children}</span>
    </button>
  );
};

export default AnimatedGlowButton;