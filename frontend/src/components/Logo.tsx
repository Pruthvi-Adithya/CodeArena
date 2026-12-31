import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ size = 'md', showText = true }) => {
  const iconSize = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-10 w-10' : 'h-8 w-8';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconSize} shrink-0 drop-shadow-[0_0_12px_rgba(99,102,241,0.35)]`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ca-hex" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="55%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#A855F7" />
          </linearGradient>
          <linearGradient id="ca-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#121521" />
            <stop offset="100%" stopColor="#0B0D14" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="15" fill="url(#ca-bg)" />
        <path
          d="M32 9L52.5 20.8V43.2L32 55L11.5 43.2V20.8L32 9Z"
          stroke="url(#ca-hex)"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M24.5 25.5L18 32L24.5 38.5M39.5 25.5L46 32L39.5 38.5M34.5 22.5L29.5 41.5"
          stroke="#F1F5F9"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showText && (
        <span className={`${textSize} font-bold tracking-tight text-white`}>
          Code<span className="text-gradient-arena">Arena</span>
        </span>
      )}
    </div>
  );
};
