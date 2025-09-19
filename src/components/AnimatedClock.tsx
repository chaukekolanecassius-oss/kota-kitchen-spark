import React from 'react';
import './AnimatedClock.css';

const AnimatedClock: React.FC<{ className?: string }> = ({ className = "" }) => {
  return (
    <div className={`animated-clock ${className}`}></div>
  );
};

export default AnimatedClock;