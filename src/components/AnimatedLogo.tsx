import React from 'react';
import './AnimatedLogo.css';

export const AnimatedLogo = () => {
  return (
    <svg className="main-logo-svg" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
            <linearGradient id="c1-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--logo-c1-stop1)"/>
                <stop offset="30%" stopColor="var(--logo-c1-stop2)"/>
                <stop offset="70%" stopColor="var(--logo-c1-stop3)"/>
                <stop offset="100%" stopColor="var(--logo-c1-stop4)"/>
            </linearGradient>
            
            <linearGradient id="c2-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--logo-c2-stop1)"/>
                <stop offset="100%" stopColor="var(--logo-c2-stop2)"/>
            </linearGradient>
        </defs>

        <path 
            className="path-c1"
            d="M 50 15 A 35 35 0 1 0 50 85" 
            stroke="url(#c1-gradient)" 
            strokeWidth="10" 
            strokeLinecap="round" 
            strokeLinejoin="round"
        />
        
        <path 
            className="path-c2"
            d="M 50 15 A 35 35 0 1 1 50 85" 
            stroke="url(#c2-gradient)" 
            strokeWidth="10" 
            strokeLinecap="round" 
            strokeLinejoin="round"
        />
    </svg>
  );
};