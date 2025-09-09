import React from 'react';

interface AnimatedHamburgerProps {
  isOpen: boolean;
  onToggle: () => void;
}

const AnimatedHamburger: React.FC<AnimatedHamburgerProps> = ({ isOpen, onToggle }) => {
  return (
    <div className="hamburger-wrapper relative z-50 block visible opacity-100 md:hidden">
      <label className="cursor-pointer block relative">
        <input 
          type="checkbox" 
          className="hidden"
          checked={isOpen}
          onChange={onToggle}
        />
        <svg 
          viewBox="0 0 32 32" 
          className={`h-10 w-10 transition-transform duration-600 ${isOpen ? 'rotate-[-45deg]' : ''} block visible opacity-100`}
          style={{ 
            transitionTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
            zIndex: 50
          }}
        >
          <path 
            className={`hamburger-line hamburger-line-top-bottom transition-all duration-600 ${
              isOpen 
                ? '[stroke-dasharray:20_300] [stroke-dashoffset:-32.42]' 
                : '[stroke-dasharray:12_63]'
            }`}
            d="M27 10 13 10C10.8 10 9 8.2 9 6 9 3.5 10.8 2 13 2 15.2 2 17 3.8 17 6L17 26C17 28.2 18.8 30 21 30 23.2 30 25 28.2 25 26 25 23.8 23.2 22 21 22L7 22" 
            fill="none"
            stroke="white"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3"
            style={{ 
              transitionTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
              transitionProperty: 'stroke-dasharray, stroke-dashoffset'
            }}
          />
          <path 
            className="hamburger-line transition-all duration-600"
            d="M7 16 27 16" 
            fill="none"
            stroke="white"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3"
            style={{ 
              transitionTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
              transitionProperty: 'stroke-dasharray, stroke-dashoffset'
            }}
          />
        </svg>
      </label>
    </div>
  );
}

export default AnimatedHamburger;