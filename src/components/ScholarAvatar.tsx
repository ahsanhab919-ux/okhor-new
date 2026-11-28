import React from 'react';
import { SmartImage } from './SmartImage';

interface ScholarAvatarProps {
  name: string;
  initials: string;
  image?: string;
  accentColor?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-7 h-7 text-[10px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-xl',
};

export const ScholarAvatar: React.FC<ScholarAvatarProps> = ({
  name,
  initials,
  image,
  accentColor = '#adc6ff',
  size = 'md',
  className = '',
}) => {
  if (image) {
    return (
      <div
        className={`relative rounded-full overflow-hidden shrink-0 ring-1 ring-outline-variant/40 bg-surface-container-high ${SIZE_MAP[size]} ${className}`}
      >
        <SmartImage src={image} alt={name} className="w-full h-full object-cover" />
      </div>
    );
  }

  return (
    <div
      aria-label={name}
      className={`relative rounded-full shrink-0 flex items-center justify-center font-headline font-bold tracking-tight select-none ring-1 ring-outline-variant/40 bg-surface-container-highest text-on-surface ${SIZE_MAP[size]} ${className}`}
      style={{
        backgroundImage: `radial-gradient(circle at 25% 20%, ${accentColor}33, transparent 70%)`,
      }}
    >
      <span>{initials}</span>
    </div>
  );
};

export const GoogleLogoSvg: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#EA4335"
      d="M12 5.04c1.62 0 3.07.56 4.21 1.65l3.15-3.15C17.45 1.77 14.96.8 12 .8 7.62.8 3.84 3.31 2.02 6.97l3.67 2.85C6.56 7.21 9.06 5.04 12 5.04z"
    />
    <path
      fill="#4285F4"
      d="M23.04 12.26c0-.81-.07-1.59-.21-2.34H12v4.43h6.19c-.27 1.43-1.08 2.65-2.3 3.46l3.55 2.76c2.07-1.91 3.6-4.73 3.6-8.31z"
    />
    <path
      fill="#FBBC05"
      d="M5.69 14.18c-.22-.66-.35-1.36-.35-2.08s.13-1.42.35-2.08L2.02 7.17C1.27 8.66.84 10.34.84 12.1s.43 3.44 1.18 4.93l3.67-2.85z"
    />
    <path
      fill="#34A853"
      d="M12 23.2c3.24 0 5.96-1.07 7.95-2.9l-3.55-2.76c-1.07.72-2.44 1.15-4.4 1.15-2.94 0-5.44-1.98-6.33-4.65l-3.67 2.85C3.84 20.69 7.62 23.2 12 23.2z"
    />
  </svg>
);

export const GitHubLogoSvg: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.79-.01 3.17 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
  </svg>
);

export const AppleLogoSvg: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M16.36 12.76c-.02-2.06 1.68-3.05 1.76-3.1-.96-1.41-2.45-1.6-2.98-1.62-1.26-.13-2.47.75-3.11.75-.64 0-1.64-.73-2.69-.71-1.38.02-2.66.81-3.37 2.05-1.44 2.5-.37 6.2 1.03 8.23.69.99 1.5 2.1 2.57 2.06 1.04-.04 1.43-.67 2.68-.67 1.25 0 1.6.67 2.69.65 1.11-.02 1.82-1 2.5-2 .79-1.15 1.11-2.27 1.13-2.33-.02-.01-2.19-.84-2.21-3.31zM14.3 6.53c.57-.69.96-1.65.85-2.61-.82.03-1.82.55-2.41 1.24-.52.61-.98 1.59-.86 2.53.92.07 1.85-.47 2.42-1.16z" />
  </svg>
);
