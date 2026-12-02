import React from 'react';
import type { RideServiceKind, RideServiceShortcut } from '../types';

export const TopMapBackdrop: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-x-0 top-0 h-44 overflow-hidden select-none"
  >
    <svg
      viewBox="0 0 400 180"
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full opacity-85"
    >
      <defs>
        <linearGradient id="grap-map-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E6ECE9" />
          <stop offset="62%" stopColor="#EEF2F0" />
          <stop offset="100%" stopColor="#F3F4F6" />
        </linearGradient>
      </defs>
      <rect width="400" height="180" fill="url(#grap-map-fade)" />
      {/* Stylized isometric city blocks */}
      <g fill="#FFFFFF" fillOpacity="0.68" stroke="#DCE3DF" strokeWidth="1">
        <polygon points="16,12 104,4 114,52 24,62" />
        <polygon points="124,6 226,-6 238,44 134,56" />
        <polygon points="254,-4 368,-14 384,38 268,50" />
        <polygon points="8,76 112,64 128,122 22,134" />
        <polygon points="140,66 250,52 266,112 156,126" />
        <polygon points="274,56 392,42 406,104 290,118" />
      </g>
      {/* Major road arteries */}
      <g fill="none" stroke="#FFFFFF" strokeLinecap="round">
        <path d="M -20,70 L 420,26" strokeWidth="10" strokeOpacity="0.92" />
        <path d="M -10,142 L 420,96" strokeWidth="8" strokeOpacity="0.78" />
        <path d="M 118,-10 L 148,175" strokeWidth="9" strokeOpacity="0.88" />
        <path d="M 248,-10 L 284,175" strokeWidth="7" strokeOpacity="0.82" />
      </g>
      {/* Subtle park block accent */}
      <polygon points="154,68 206,62 214,92 162,98" fill="#D1FAE5" fillOpacity="0.55" />
    </svg>
    <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#F3F4F6] to-transparent" />
  </div>
);

export const GrapCarIllustration: React.FC<{ className?: string }> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
    <ellipse cx="32" cy="51" rx="22" ry="4.5" fill="#0F172A" fillOpacity="0.10" />
    {/* Car body */}
    <path
      d="M 12,35 C 12,30 14,27 18,25 L 23,17 C 25,14 28,13 33,13 H 41 C 45,13 48,15 50,18 L 54,25 C 57,26 58,29 58,34 V 42 C 58,44.5 56,46 53.5,46 H 15 C 12.5,46 11,44 11,41.5 Z"
      fill="#00B14F"
    />
    {/* Roof & cabin highlight */}
    <path
      d="M 19,25 L 24,17.5 C 25.5,15.5 28,14.5 32,14.5 H 40 C 43.5,14.5 46,16 47.5,18.5 L 51.5,25 Z"
      fill="#34D399"
    />
    {/* Windshield & side glass */}
    <path d="M 21,24.5 L 25,18 H 35 V 24.5 Z" fill="#1F2937" />
    <path d="M 37.5,18 H 44.5 L 48.5,24.5 H 37.5 Z" fill="#374151" />
    {/* Mint hood accent */}
    <path d="M 13,34 H 56 C 57,34 58,35 58,37 V 41 C 58,43.5 56.5,45 54,45 H 14.5 C 12.5,45 11.5,43.5 11.5,41 V 36 C 11.5,35 12,34 13,34 Z" fill="#009E46" />
    {/* Headlights */}
    <rect x="13" y="31.5" width="7" height="4" rx="2" fill="#FEF08A" />
    <rect x="49" y="31.5" width="7" height="4" rx="2" fill="#E6F7EE" />
    {/* Grille */}
    <rect x="24" y="35" width="16" height="4" rx="2" fill="#065F46" />
    {/* Wheels */}
    <circle cx="20" cy="46" r="6" fill="#1F2937" />
    <circle cx="20" cy="46" r="2.6" fill="#E5E7EB" />
    <circle cx="47" cy="46" r="6" fill="#1F2937" />
    <circle cx="47" cy="46" r="2.6" fill="#E5E7EB" />
  </svg>
);

export const GrapBikeIllustration: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
    <ellipse cx="32" cy="52" rx="20" ry="4" fill="#0F172A" fillOpacity="0.10" />
    {/* Wheels */}
    <circle cx="18" cy="44" r="8" fill="#1F2937" />
    <circle cx="18" cy="44" r="3.6" fill="#E5E7EB" />
    <circle cx="46" cy="44" r="8" fill="#1F2937" />
    <circle cx="46" cy="44" r="3.6" fill="#E5E7EB" />
    {/* Scooter body */}
    <path
      d="M 15,38 C 17,31 23,29 29,30 L 34,35 H 41 L 39,20 C 39,17 41,15 44,15 H 49 V 19 H 44.5 L 47,36 C 48.5,38 48.5,41 46,42 H 21 Z"
      fill="#00B14F"
    />
    {/* Seat */}
    <path d="M 17,29 C 17,27 19,26 22,26 H 31 C 33,26 34,27.5 34,29.5 C 34,30.5 32.5,31 30.5,31 H 18.5 C 17.5,31 17,30 17,29 Z" fill="#1F2937" />
    {/* Front fairing & headlight */}
    <path d="M 41,22 C 45,22 49,26 50,33 L 44,34 Z" fill="#34D399" />
    <circle cx="47.5" cy="24" r="2.8" fill="#FEF08A" />
  </svg>
);

export const GrapExpressIllustration: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
    <ellipse cx="32" cy="53" rx="18" ry="3.8" fill="#0F172A" fillOpacity="0.10" />
    {/* Box base */}
    <polygon points="14,24 32,15 50,24 50,44 32,53 14,44" fill="#34D399" />
    <polygon points="14,24 32,33 32,53 14,44" fill="#10B981" />
    <polygon points="50,24 32,33 32,53 50,44" fill="#008A3E" />
    {/* Top flap highlight */}
    <polygon points="14,24 32,15 50,24 32,33" fill="#6EE7B7" />
    {/* Ribbon tape */}
    <polygon points="23,19.5 28,17 46,26 41,28.5" fill="#FEF08A" />
    <polygon points="41,28.5 46,26 46,35 41,37.5" fill="#FACC15" />
  </svg>
);

export const VehicleBadgeArtwork: React.FC<{ kind: RideServiceKind }> = ({ kind }) => {
  if (kind === 'car') return <GrapCarIllustration className="w-9 h-9" />;
  if (kind === 'express') return <GrapExpressIllustration className="w-8 h-8" />;
  return <GrapBikeIllustration className="w-9 h-9" />;
};

export const ServiceTileArtwork: React.FC<{ kind: RideServiceShortcut['iconKind'] }> = ({ kind }) => {
  switch (kind) {
    case 'bike':
      return <GrapBikeIllustration className="w-10 h-10" />;
    case 'express':
      return <GrapExpressIllustration className="w-10 h-10" />;
    case 'intercity':
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" className="w-10 h-10">
          <path d="M 10,44 L 22,18 L 42,22 L 54,14 L 48,46 L 34,50 L 18,46 Z" fill="#FDE68A" />
          <path d="M 18,41 C 25,36 28,28 36,27 C 41,26 44,23 47,20" fill="none" stroke="#00B14F" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="4 4" />
          <circle cx="20" cy="39" r="5" fill="#10B981" />
          <circle cx="20" cy="39" r="2" fill="#FFFFFF" />
          <path d="M 45,14 C 41,14 38,17 38,21 C 38,26 45,32 45,32 C 45,32 52,26 52,21 C 52,17 49,14 45,14 Z" fill="#EF4444" />
          <circle cx="45" cy="21" r="2.2" fill="#FFFFFF" />
        </svg>
      );
    case 'airport':
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" className="w-10 h-10">
          <ellipse cx="32" cy="52" rx="16" ry="3.5" fill="#0F172A" fillOpacity="0.08" />
          <path
            d="M 52,18 C 54,20 53,23 50,26 L 38,35 L 42,50 L 37,52 L 29,39 L 20,44 L 21,50 L 17,51 L 14,43 L 8,40 L 10,36 L 16,37 L 23,29 L 11,20 L 14,16 L 30,21 L 43,14 C 47,12 50,15 52,18 Z"
            fill="#10B981"
          />
          <path d="M 42,17 L 48,21 L 44,24 L 38,20 Z" fill="#1F2937" fillOpacity="0.7" />
        </svg>
      );
    case 'member':
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" className="w-10 h-10">
          <polygon points="18,16 46,16 54,28 32,52 10,28" fill="#34D399" />
          <polygon points="18,16 32,16 25,28 10,28" fill="#A7F3D0" />
          <polygon points="46,16 54,28 39,28 32,16" fill="#10B981" />
          <polygon points="25,28 39,28 32,52" fill="#00B14F" />
          <polygon points="10,28 25,28 32,52" fill="#059669" />
          <polygon points="39,28 54,28 32,52" fill="#047857" />
        </svg>
      );
    case 'gift':
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" className="w-10 h-10">
          <rect x="13" y="24" width="38" height="26" rx="5" fill="#10B981" />
          <rect x="11" y="20" width="42" height="9" rx="3" fill="#34D399" />
          <rect x="29" y="20" width="6" height="30" fill="#FACC15" />
          <path d="M 32,20 C 26,12 20,14 22,19 C 23,21 28,20 32,20 Z" fill="#FDE047" />
          <path d="M 32,20 C 38,12 44,14 42,19 C 41,21 36,20 32,20 Z" fill="#FACC15" />
        </svg>
      );
    case 'selfdrive':
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" className="w-10 h-10">
          <g transform="rotate(-24 32 32)">
            <rect x="24" y="10" width="16" height="25" rx="6" fill="#1F2937" />
            <circle cx="32" cy="18" r="2.4" fill="#10B981" />
            <rect x="28.5" y="24" width="7" height="3" rx="1.5" fill="#9CA3AF" />
            <rect x="29.5" y="35" width="5" height="17" rx="2" fill="#94A3B8" />
            <rect x="33" y="42" width="4" height="2.5" rx="1" fill="#64748B" />
            <rect x="33" y="47" width="4" height="2.5" rx="1" fill="#64748B" />
          </g>
        </svg>
      );
    case 'hourly':
    default:
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" className="w-10 h-10">
          <circle cx="32" cy="32" r="19" fill="#E6F7EE" stroke="#00B14F" strokeWidth="4" />
          <path d="M 32,20 V 33 L 41,38" fill="none" stroke="#1F2937" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="32" cy="32" r="2.8" fill="#00B14F" />
        </svg>
      );
  }
};
