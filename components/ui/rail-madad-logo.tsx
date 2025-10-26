import React from 'react';

interface RailMadadLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'full' | 'icon-only';
}

export const RailMadadLogo: React.FC<RailMadadLogoProps> = ({ 
  className = "", 
  size = "md",
  variant = "icon-only" 
}) => {
  const sizeClasses = {
    sm: "w-6 h-6",
    md: "w-8 h-8", 
    lg: "w-12 h-12",
    xl: "w-16 h-16"
  };

  if (variant === "icon-only") {
    return (
      <div className={`${sizeClasses[size]} ${className}`}>
        <svg
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full"
        >
          {/* Circular background with gradient */}
          <defs>
            <linearGradient id="bgGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2563eb" />
              <stop offset="100%" stopColor="#ea580c" />
            </linearGradient>
            <linearGradient id="trainGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#f1f5f9" />
            </linearGradient>
          </defs>
          
          {/* Background circle */}
          <circle cx="50" cy="50" r="48" fill="url(#bgGradient)" />
          
          {/* Train body */}
          <rect x="25" y="35" width="50" height="20" rx="4" fill="url(#trainGradient)" />
          
          {/* Train front */}
          <path d="M70 35 L80 40 L80 50 L70 55 Z" fill="url(#trainGradient)" />
          
          {/* Train windows */}
          <rect x="30" y="40" width="6" height="6" rx="1" fill="#2563eb" />
          <rect x="40" y="40" width="6" height="6" rx="1" fill="#2563eb" />
          <rect x="50" y="40" width="6" height="6" rx="1" fill="#2563eb" />
          <rect x="60" y="40" width="6" height="6" rx="1" fill="#2563eb" />
          
          {/* Train wheels */}
          <circle cx="32" cy="58" r="4" fill="#475569" />
          <circle cx="45" cy="58" r="4" fill="#475569" />
          <circle cx="58" cy="58" r="4" fill="#475569" />
          <circle cx="71" cy="58" r="4" fill="#475569" />
          
          {/* Wheel details */}
          <circle cx="32" cy="58" r="2" fill="#64748b" />
          <circle cx="45" cy="58" r="2" fill="#64748b" />
          <circle cx="58" cy="58" r="2" fill="#64748b" />
          <circle cx="71" cy="58" r="2" fill="#64748b" />
          
          {/* Rail tracks */}
          <rect x="20" y="65" width="60" height="2" fill="#6b7280" />
          <rect x="20" y="70" width="60" height="2" fill="#6b7280" />
          
          {/* Track sleepers */}
          <rect x="25" y="63" width="2" height="12" fill="#8b5cf6" />
          <rect x="32" y="63" width="2" height="12" fill="#8b5cf6" />
          <rect x="39" y="63" width="2" height="12" fill="#8b5cf6" />
          <rect x="46" y="63" width="2" height="12" fill="#8b5cf6" />
          <rect x="53" y="63" width="2" height="12" fill="#8b5cf6" />
          <rect x="60" y="63" width="2" height="12" fill="#8b5cf6" />
          <rect x="67" y="63" width="2" height="12" fill="#8b5cf6" />
          <rect x="74" y="63" width="2" height="12" fill="#8b5cf6" />
          
          {/* Indian flag colors accent */}
          <rect x="25" y="25" width="50" height="2" fill="#ff9933" />
          <rect x="25" y="28" width="50" height="2" fill="#ffffff" />
          <rect x="25" y="31" width="50" height="2" fill="#138808" />
          
          {/* AI accent - small circuit pattern */}
          <circle cx="85" cy="15" r="8" fill="rgba(255,255,255,0.2)" />
          <circle cx="85" cy="15" r="3" fill="#00ff88" />
          <path d="M82 15 L88 15 M85 12 L85 18" stroke="#00ff88" strokeWidth="1" />
        </svg>
      </div>
    );
  }

  // Full logo with text
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className={sizeClasses[size]}>
        <svg
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full"
        >
          <defs>
            <linearGradient id="bgGradientFull" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2563eb" />
              <stop offset="100%" stopColor="#ea580c" />
            </linearGradient>
          </defs>
          
          <circle cx="50" cy="50" r="48" fill="url(#bgGradientFull)" />
          
          {/* Simplified train for smaller space */}
          <rect x="30" y="40" width="40" height="12" rx="2" fill="white" />
          <path d="M65 40 L75 45 L75 52 L65 52 Z" fill="white" />
          <circle cx="37" cy="55" r="3" fill="#475569" />
          <circle cx="50" cy="55" r="3" fill="#475569" />
          <circle cx="63" cy="55" r="3" fill="#475569" />
          
          <rect x="30" y="60" width="40" height="1" fill="#6b7280" />
          <rect x="30" y="63" width="40" height="1" fill="#6b7280" />
        </svg>
      </div>
      
      {size !== 'sm' && (
        <div className="text-left">
          <div className="font-bold text-primary text-sm leading-none">
            Rail Madad
          </div>
          <div className="text-xs text-muted-foreground leading-none">
            AI Assistant
          </div>
        </div>
      )}
    </div>
  );
};

export default RailMadadLogo;