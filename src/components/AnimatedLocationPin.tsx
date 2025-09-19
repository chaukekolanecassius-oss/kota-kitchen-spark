import React from 'react';
import './AnimatedLocationPin.css';

const AnimatedLocationPin: React.FC<{ className?: string }> = ({ className = "" }) => {
  return (
    <div className={`location-pin-container ${className}`}>
      <div className="pin-box">
        <div className="pin-circle">
          <div className="pin-inner"></div>
          <div className="pin-highlight"></div>
        </div>
        <div className="pin-square"></div>
      </div>
      <div className="pin-shadow"></div>
    </div>
  );
};

export default AnimatedLocationPin;