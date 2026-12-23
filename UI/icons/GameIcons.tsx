import React from 'react';
import type { EquipmentId } from '../../EQUIPMENT/equipmentRegistry';
import type { WeatherProfileId } from '../../CORE/WEATHER/weatherSystem';

interface IconProps {
  className?: string;
}

export const IconRubezhEmblem: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className}>
    <path d="M12 2L4 6v6c0 5 3.4 9.3 8 10 4.6-.7 8-5 8-10V6l-8-4z" />
    <path d="M9 12h6M12 7v10" />
  </svg>
);

export const IconPlay: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className}>
    <polygon points="7 5 19 12 7 19 7 5" fill="currentColor" fillOpacity="0.2" />
  </svg>
);

export const IconCampaign: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className}>
    <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6z" />
    <path d="M9 4v14M15 6v14" />
  </svg>
);

export const IconMultiplayer: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className}>
    <circle cx="9" cy="8" r="3" />
    <path d="M3 19c0-3 2.5-5 6-5s6 2 6 5" />
    <circle cx="17" cy="9" r="2.5" />
    <path d="M16.5 14.5c2.5.4 4.5 2 4.5 4.5" />
  </svg>
);

export const IconLoadout: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className}>
    <rect x="5" y="7" width="14" height="13" rx="2" />
    <path d="M9 7V5a3 3 0 016 0v2" />
    <path d="M5 12h14" />
  </svg>
);

export const IconProfile: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className}>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <circle cx="9.5" cy="10.5" r="2.2" />
    <path d="M6.5 16c.6-1.8 2-2.5 3-2.5s2.4.7 3 2.5M14.5 10h4M14.5 14h4" />
  </svg>
);

export const IconSettings: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.6 1.6 0 00.3 1.8l.1.1a2 2 0 01-2.8 2.8l-.1-.1a1.6 1.6 0 00-1.8-.3 1.6 1.6 0 00-1 1.5V21a2 2 0 01-4 0v-.2a1.6 1.6 0 00-1-1.5 1.6 1.6 0 00-1.8.3l-.1.1a2 2 0 01-2.8-2.8l.1-.1a1.6 1.6 0 00.3-1.8 1.6 1.6 0 00-1.5-1H3a2 2 0 010-4h.2a1.6 1.6 0 001.5-1 1.6 1.6 0 00-.3-1.8l-.1-.1a2 2 0 012.8-2.8l.1.1a1.6 1.6 0 001.8.3H9a1.6 1.6 0 001-1.5V3a2 2 0 014 0v.2a1.6 1.6 0 001 1.5 1.6 1.6 0 001.8-.3l.1-.1a2 2 0 012.8 2.8l-.1.1a1.6 1.6 0 00-.3 1.8V9a1.6 1.6 0 001.5 1H21a2 2 0 010 4h-.2a1.6 1.6 0 00-1.5 1z" />
  </svg>
);

export const IconFullscreen: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className}>
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
  </svg>
);

export const IconPause: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
    <line x1="8" y1="5" x2="8" y2="19" />
    <line x1="16" y1="5" x2="16" y2="19" />
  </svg>
);

export const IconCrosshair: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className}>
    <circle cx="12" cy="12" r="7" />
    <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
  </svg>
);

export const IconScope: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className}>
    <circle cx="12" cy="12" r="8" />
    <circle cx="12" cy="12" r="2.5" />
    <path d="M12 4v3M12 17v3M4 12h3M17 12h3" />
  </svg>
);

export const IconReload: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className}>
    <path d="M20 11a8 8 0 10-2.3 5.6" />
    <polyline points="20 4 20 11 13 11" />
  </svg>
);

export const IconHandInteract: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className}>
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <path d="M9 12h6M12 9v6" />
  </svg>
);

export const IconCheck: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className}>
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

export const IconEquipmentItem: React.FC<{ id: EquipmentId; className?: string }> = ({ id, className = 'w-5 h-5' }) => {
  if (id === 'eq_kr74') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={className}>
        <path d="M2 11h15l4-1v2l-4 1H12l-1 4H8l1-4H5l-2 3H2v-5z" />
        <path d="M11 13l1 5h2l-1-5" />
      </svg>
    );
  }
  if (id === 'eq_pm9') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={className}>
        <path d="M3 9h14v3h-6l-2 7H6l1.5-7H3V9z" />
        <path d="M17 9.5h4v2h-4" />
      </svg>
    );
  }
  if (id === 'eq_scanner') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={className}>
        <rect x="6" y="4" width="12" height="16" rx="2" />
        <rect x="8.5" y="7" width="7" height="5" />
        <circle cx="12" cy="16" r="1.5" />
      </svg>
    );
  }
  if (id === 'eq_radio') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={className}>
        <path d="M8 8V3M16 11a4 4 0 00-4-4" />
        <rect x="6" y="8" width="12" height="13" rx="2" />
        <path d="M9 12h6M9 16h6" />
      </svg>
    );
  }
  if (id === 'eq_medkit') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={className}>
        <rect x="4" y="6" width="16" height="14" rx="2" />
        <path d="M9 6V4h6v2M12 10v6M9 13h6" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={className}>
      <path d="M7 11V6a1.5 1.5 0 013 0v4M10 10V5a1.5 1.5 0 013 0v5M13 10V6a1.5 1.5 0 013 0v6l1.5-1a1.5 1.5 0 012 2.2l-3.5 4.8A4 4 0 0112.8 20H10a4 4 0 01-4-4v-5a1.5 1.5 0 013 0" />
    </svg>
  );
};

export const IconWeather: React.FC<{ id: WeatherProfileId; className?: string }> = ({ id, className = 'w-4 h-4' }) => {
  if (id === 'clear_night' || id === 'cold_moonlit_night') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className}>
        <path d="M20 14.5A8 8 0 119.5 4 6.5 6.5 0 0020 14.5z" />
      </svg>
    );
  }
  if (id === 'cold_overcast' || id === 'cloudy_evening' || id === 'morning_mist' || id === 'dense_haze') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className}>
        <path d="M6.5 17h11a4 4 0 00.5-8 5.5 5.5 0 00-10.7-1.2A3.8 3.8 0 006.5 17z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3v2M12 19v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M3 12h2M19 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
};
