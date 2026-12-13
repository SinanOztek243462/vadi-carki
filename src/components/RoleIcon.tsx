import type { RoleId } from '../types/lol';

interface RoleIconProps {
  role: RoleId;
  className?: string;
}

export function RoleIcon({ role, className = 'role-svg' }: RoleIconProps) {
  switch (role) {
    case 'TOP':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M4 17V4H17"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
          <path
            d="M20 7V20H7"
            stroke="currentColor"
            strokeOpacity="0.32"
            strokeWidth="2.2"
            strokeLinecap="square"
          />
          <rect x="10" y="10" width="4" height="4" fill="currentColor" fillOpacity="0.4" />
        </svg>
      );
    case 'JUNGLE':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 3C9.5 7.2 9.5 11.4 12 16C14.5 11.4 14.5 7.2 12 3Z"
            fill="currentColor"
          />
          <path
            d="M5.5 9C5.5 14 7.8 17.6 11 20.5C9.5 16.4 8.5 12.6 5.5 9Z"
            fill="currentColor"
            fillOpacity="0.82"
          />
          <path
            d="M18.5 9C18.5 14 16.2 17.6 13 20.5C14.5 16.4 15.5 12.6 18.5 9Z"
            fill="currentColor"
            fillOpacity="0.82"
          />
        </svg>
      );
    case 'MID':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M4 14V4H14" stroke="currentColor" strokeOpacity="0.32" strokeWidth="2.2" />
          <path d="M20 10V20H10" stroke="currentColor" strokeOpacity="0.32" strokeWidth="2.2" />
          <path d="M4.5 19.5L19.5 4.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'ADC':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M4 17V4H17"
            stroke="currentColor"
            strokeOpacity="0.32"
            strokeWidth="2.2"
            strokeLinecap="square"
          />
          <path
            d="M20 7V20H7"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
          <rect x="9.5" y="9.5" width="5" height="5" fill="currentColor" fillOpacity="0.45" />
        </svg>
      );
    case 'SUPPORT':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 3.5L18.5 6.5V12C18.5 16.1 15.7 19.2 12 20.8C8.3 19.2 5.5 16.1 5.5 12V6.5L12 3.5Z"
            stroke="currentColor"
            strokeWidth="2"
            fill="currentColor"
            fillOpacity="0.22"
          />
          <path d="M12 8V15.5M8.5 11.75H15.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
  }
}
