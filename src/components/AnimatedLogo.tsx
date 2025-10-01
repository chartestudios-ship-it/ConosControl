import React from 'react';
import './AnimatedLogo.css';

export const AnimatedLogo = () => {
  return (
    <svg className="main-logo-svg" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
            <linearGradient id="metallicGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#eeeeee"/>
                <stop offset="30%" stopColor="#c9c9c9"/>
                <stop offset="70%" stopColor="#e9e9e9"/>
                <stop offset="100%" stopColor="#b0b0b0"/>
            </linearGradient>
            
            <linearGradient id="darkGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#2c3e50"/>
                <stop offset="100%" stopColor="#1e272e"/>
            </linearGradient>
        </defs>

        <path 
            className="path-c1"
            d="M 50 15 A 35 35 0 1 0 50 85" 
            stroke="url(#metallicGradient)" 
            strokeWidth="10" 
            strokeLinecap="round" 
            strokeLinejoin="round"
        />
        
        <path 
            className="path-c2"
            d="M 50 15 A 35 35 0 1 1 50 85" 
            stroke="url(#darkGradient)" 
            strokeWidth="10" 
            strokeLinecap="round" 
            strokeLinejoin="round"
        />
    </svg>
  );
};