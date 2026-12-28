import React from 'react';
import type { DieValue, FloraKind, HallKind, Tile, ZoneType } from '../../engine/types';
import { ESSENCE_NAMES, FLORA_META, ZONES } from '../../engine/catalog';

const BASE = import.meta.env.BASE_URL;

export function getZoneArtUrl(zone: ZoneType): string {
  return `${BASE}art/zone_${zone}.jpg`;
}

export const LUNA_CAT_URL = `${BASE}art/luna_cat.jpg`;

/** Real fine-art editorial white cat Luna (seamlessly blended onto dark obsidian) */
export const LunaCatSVG: React.FC<{ className?: string; glow?: boolean }> = ({
  className = 'w-16 h-16',
  glow = true,
}) => (
  <img
    src={LUNA_CAT_URL}
    alt="Біла кішка Луна"
    draggable={false}
    className={`object-contain select-none pointer-events-none art-blend ${
      glow ? 'drop-shadow-[0_0_16px_rgba(242,217,157,0.45)]' : ''
    } ${className}`}
  />
);

/** Crisp Art Deco emblems for each of the 6 jewel zones */
export const ZoneIconSVG: React.FC<{
  zone: ZoneType;
  className?: string;
  color?: string;
}> = ({ zone, className = 'w-5 h-5', color }) => {
  const stroke = color ?? ZONES[zone].border;
  switch (zone) {
    case 'observatory':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 19h14" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
          <path
            d="M7 19v-6a5 5 0 0 1 10 0v6"
            stroke={stroke}
            strokeWidth="1.5"
            fill={stroke}
            fillOpacity="0.18"
          />
          <path d="M12 8l5-4" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="17.5" cy="3.5" r="1.4" fill={stroke} />
          <path d="M7 14h10" stroke={stroke} strokeWidth="1.2" />
        </svg>
      );
    case 'greenhouse':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path
            d="M12 20c0-7 4-12 8-14-1 7-4 11-8 14z"
            stroke={stroke}
            strokeWidth="1.5"
            fill={stroke}
            fillOpacity="0.24"
            strokeLinejoin="round"
          />
          <path
            d="M12 20c0-6-4-10-8-11 1 6 4 9 8 11z"
            stroke={stroke}
            strokeWidth="1.5"
            fill={stroke}
            fillOpacity="0.16"
            strokeLinejoin="round"
          />
          <path d="M12 20v-7" stroke={stroke} strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'pool':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path
            d="M14.5 4.5a6.5 6.5 0 1 0 5 10.5 5 5 0 1 1-5-10.5z"
            stroke={stroke}
            strokeWidth="1.5"
            fill={stroke}
            fillOpacity="0.22"
          />
          <path
            d="M4 18.5c2-1.5 4-1.5 6 0s4 1.5 6 0 3-1 4-1"
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'hall':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path
            d="M12 2.5l2.3 7.2L21.5 12l-7.2 2.3L12 21.5l-2.3-7.2L2.5 12l7.2-2.3L12 2.5z"
            stroke={stroke}
            strokeWidth="1.5"
            fill={stroke}
            fillOpacity="0.22"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="2" fill={stroke} />
        </svg>
      );
    case 'workshop':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="4.5" stroke={stroke} strokeWidth="1.5" fill={stroke} fillOpacity="0.2" />
          <circle cx="12" cy="12" r="1.6" fill={stroke} />
          <path
            d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'knowledge':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path
            d="M12 3l8 9-8 9-8-9 8-9z"
            stroke={stroke}
            strokeWidth="1.5"
            fill={stroke}
            fillOpacity="0.18"
            strokeLinejoin="round"
          />
          <path d="M12 7.5l4 4.5-4 4.5-4-4.5 4-4.5z" stroke={stroke} strokeWidth="1.2" />
          <circle cx="12" cy="12" r="1.4" fill={stroke} />
        </svg>
      );
  }
};

/** Small Flora emblem for Greenhouse tiles */
export const FloraIconSVG: React.FC<{ kind: FloraKind; className?: string }> = ({
  kind,
  className = 'w-4 h-4',
}) => {
  const c = FLORA_META[kind].color;
  switch (kind) {
    case 'orchid':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="7" r="3.5" fill={c} fillOpacity="0.88" />
          <circle cx="7" cy="13" r="3.5" fill={c} fillOpacity="0.72" />
          <circle cx="17" cy="13" r="3.5" fill={c} fillOpacity="0.72" />
          <circle cx="12" cy="16.5" r="2.8" fill={c} />
          <circle cx="12" cy="12" r="2" fill="#ECD29B" />
        </svg>
      );
    case 'owl':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M7 6l2 2h6l2-2 1 6a6 6 0 0 1-12 0l1-6z" fill={c} fillOpacity="0.92" />
          <circle cx="9.8" cy="11.5" r="1.6" fill="#182230" />
          <circle cx="14.2" cy="11.5" r="1.6" fill="#182230" />
          <path d="M11.2 13.5h1.6l-.8 1.5z" fill="#D4AF6A" />
        </svg>
      );
    case 'butterfly':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 12C9 6 3 6 4 11c0 3 4 4 8 1z" fill={c} fillOpacity="0.9" />
          <path d="M12 12c3-6 9-6 8-1 0 3-4 4-8 1z" fill={c} fillOpacity="0.9" />
          <path d="M12 12c-3 2-5 6-3 8 2 1 3-3 3-8z" fill={c} fillOpacity="0.7" />
          <path d="M12 12c3 2 5 6 3 8-2 1-3-3-3-8z" fill={c} fillOpacity="0.7" />
          <path d="M12 6v13" stroke="#EFE7D8" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'stag':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M8 10L5 5M6 7L4 8M16 10l3-5M18 7l2 1" stroke={c} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M8 10h8l-1 6-3 4-3-4-1-6z" fill={c} fillOpacity="0.88" stroke={c} strokeWidth="1" />
          <circle cx="10.2" cy="13.5" r="0.9" fill="#0B1017" />
          <circle cx="13.8" cy="13.5" r="0.9" fill="#0B1017" />
        </svg>
      );
  }
};

/** Compact Hall badge abbreviation */
export function getHallShortLabel(kind: HallKind): string {
  switch (kind) {
    case 'chest':
      return '+4П';
    case 'treasury':
      return '+2М';
    case 'atelier':
      return 'ПРОД';
    case 'portal':
      return 'ЗАЛ';
    case 'dome':
      return 'ОМЗ';
    case 'terrace':
      return 'ОО';
    case 'lunaTower':
      return 'БУДЬ';
    case 'lighthouse':
      return '+4★';
  }
}

/** 3D Sculpted Ivory & Gold Die face matching the luxury Art Deco mockup */
export const DieFaceSVG: React.FC<{
  value: DieValue;
  size?: number;
  used?: boolean;
  selected?: boolean;
  isEclipse?: boolean;
}> = ({ value, size = 46, used = false, selected = false, isEclipse = false }) => {
  const pips: Record<DieValue, Array<[number, number]>> = {
    1: [[50, 44]],
    2: [
      [30, 28],
      [70, 60],
    ],
    3: [
      [29, 27],
      [50, 44],
      [71, 61],
    ],
    4: [
      [31, 27],
      [69, 27],
      [31, 61],
      [69, 61],
    ],
    5: [
      [30, 26],
      [70, 26],
      [50, 44],
      [30, 62],
      [70, 62],
    ],
    6: [
      [31, 24],
      [69, 24],
      [31, 44],
      [69, 44],
      [31, 64],
      [69, 64],
    ],
  };

  const uid = isEclipse ? 'ec' : 'iv';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`transition-all duration-150 ${used ? 'opacity-28 grayscale' : ''} ${
        selected
          ? 'scale-108 -translate-y-0.5 drop-shadow-[0_0_14px_rgba(242,217,157,0.75)]'
          : 'drop-shadow-[0_6px_8px_rgba(0,0,0,0.65)]'
      }`}
    >
      <defs>
        <linearGradient id={`dieTop_${uid}`} x1="15" y1="8" x2="85" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isEclipse ? '#4A3A63' : '#FAF3E6'} />
          <stop offset="55%" stopColor={isEclipse ? '#271E38' : '#E7DAC0'} />
          <stop offset="100%" stopColor={isEclipse ? '#161121' : '#CBB68E'} />
        </linearGradient>
        <linearGradient id={`dieSide_${uid}`} x1="0" y1="76" x2="0" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isEclipse ? '#1A1328' : '#9B8458'} />
          <stop offset="100%" stopColor={isEclipse ? '#0B0812' : '#6A5634'} />
        </linearGradient>
      </defs>
      {/* 3D lower beveled edge */}
      <rect
        x="8"
        y="16"
        width="84"
        height="76"
        rx="18"
        fill={`url(#dieSide_${uid})`}
        stroke={selected ? '#FFF4CE' : '#705A34'}
        strokeWidth="2.5"
      />
      {/* Top sculpted face */}
      <rect
        x="8"
        y="6"
        width="84"
        height="74"
        rx="18"
        fill={`url(#dieTop_${uid})`}
        stroke={selected ? '#FFF3C4' : isEclipse ? '#C79EE5' : '#D4B678'}
        strokeWidth={selected ? '4.5' : '2.2'}
      />
      {/* Inner engraved gold highlight */}
      <rect
        x="14"
        y="12"
        width="72"
        height="62"
        rx="13"
        fill="none"
        stroke={isEclipse ? '#D4AF6A' : '#FFFFFF'}
        strokeOpacity={isEclipse ? 0.3 : 0.45}
        strokeWidth="1.5"
      />
      {/* Recessed sculpted pips */}
      {pips[value].map(([cx, cy], idx) => (
        <g key={idx}>
          <circle cx={cx} cy={cy + 1.2} r="8.2" fill={isEclipse ? '#ECD29B' : '#2F251A'} fillOpacity="0.35" />
          <circle
            cx={cx}
            cy={cy}
            r="7.8"
            fill={isEclipse ? '#ECD29B' : '#3E2F1E'}
            stroke={isEclipse ? '#A379BC' : '#9E8250'}
            strokeWidth="1.3"
          />
          <circle cx={cx - 2} cy={cy - 2} r="1.8" fill={isEclipse ? '#FFF8DE' : '#7C6440'} fillOpacity="0.45" />
        </g>
      ))}
    </svg>
  );
};

/** Small crystal gem representing a Star Essence (1..6) */
export const EssenceGemSVG: React.FC<{ value: DieValue; size?: number }> = ({
  value,
  size = 20,
}) => {
  const { color } = ESSENCE_NAMES[value];
  return (
    <span
      className="inline-flex items-center justify-center rounded-full font-serif-deco font-bold text-[#0B1017] shadow-md"
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, Math.round(size * 0.58)),
        background: `radial-gradient(circle at 35% 30%, #ffffff, ${color} 68%, #101620 120%)`,
        border: `1.2px solid ${color}`,
      }}
      title={`${ESSENCE_NAMES[value].name} (${value})`}
    >
      {value}
    </span>
  );
};

/** Hexagonal illustrated tile miniature used in Market, Reserve, and Modals */
export const TileChipContent: React.FC<{ tile: Tile; compact?: boolean }> = ({
  tile,
  compact = false,
}) => {
  const zm = ZONES[tile.zone];
  const isPool = tile.zone === 'pool';
  const imgSize = compact ? 'w-10 h-10' : 'w-12 h-12';

  return (
    <div className="relative flex flex-col items-center justify-center w-full h-full">
      <img
        src={getZoneArtUrl(tile.zone)}
        alt={zm.name}
        draggable={false}
        className={`${imgSize} object-contain pointer-events-none select-none ${
          isPool ? 'rounded-full scale-95' : 'art-blend scale-110'
        }`}
      />
      {/* Crisp corner pill for tile specifics */}
      {tile.zone === 'greenhouse' && tile.floraKind && (
        <span
          className="absolute -bottom-0.5 right-0 px-1 rounded bg-[#0A1D16]/95 border border-[#52B895]/80 text-[9.5px] font-serif-deco font-bold leading-tight flex items-center gap-0.5"
          style={{ color: '#D4F7EA' }}
        >
          <FloraIconSVG kind={tile.floraKind} className="w-2.5 h-2.5" />
          {tile.floraCount}
        </span>
      )}
      {tile.zone === 'hall' && tile.hallKind && (
        <span className="absolute -bottom-0.5 px-1 rounded bg-[#0D131A]/95 border border-[#C2CEDA]/75 text-[8.5px] font-bold text-[#F0F5FA] leading-tight">
          {getHallShortLabel(tile.hallKind)}
        </span>
      )}
      {tile.zone === 'knowledge' && tile.knowledgeId && (
        <span className="absolute -bottom-0.5 px-1 rounded bg-[#2B0C14]/95 border border-[#E08B9C]/80 text-[9px] font-serif-deco font-bold text-[#FCE3E8] leading-tight">
          {tile.knowledgeId}
        </span>
      )}
    </div>
  );
};
