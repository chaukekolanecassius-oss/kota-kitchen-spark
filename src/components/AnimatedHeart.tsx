import React from 'react';
import './AnimatedHeart.css';

const AnimatedHeart: React.FC<{ className?: string }> = ({ className = "" }) => {
  return (
    <div className={`animated-heart-container ${className}`}>
      <svg className="animated-heart" viewBox="0 0 24 22" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path 
          d="M11.945 21C11.835 21 11.7249 21 11.6149 20.887H11.5049C9.08422 19.6441 3.3627 16.1412 1.38217 10.6045C1.05208 9.58757 0.281877 5.40678 2.70252 2.80791C4.1329 1.22599 5.45325 1 6.33349 1C8.42405 1 10.6246 2.24294 11.945 4.05085C13.2653 2.12994 15.2459 1 17.5565 1C18.4367 1 19.7571 1.22599 21.2975 2.80791C23.7181 5.40678 22.9479 9.70056 22.6178 10.6045C20.6373 16.2542 14.8057 19.6441 12.4951 20.887C12.2751 21 12.055 21 11.945 21Z" 
          strokeLinecap="round" 
          strokeLinejoin="round"
          className="heart-path"
        />
      </svg>
    </div>
  );
};

export default AnimatedHeart;