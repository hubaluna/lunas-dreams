import React from 'react';
import type { DieValue, FloraKind, HallKind, Tile, ZoneType } from '../../engine/types';
import { ESSENCE_NAMES, FLORA_META, ZONES } from '../../engine/catalog';

const BASE = import.meta.env.BASE_URL;

export function getZoneArtUrl(zone: ZoneType): string {
  return `${BASE}art/zone_${zone}.png`;
}

export const LUNA_CAT_URL = `${BASE}art/luna_cat.png`;

export const CELESTIAL_BG_URL = `${BASE}art/bg_celestial.jpg`;

/** Real fine-art transparent RGBA white cat Luna (ZERO black box!) */
export const LunaCatSVG: React.FC<{ className?: string; glow?: boolean }> = ({
  className = 'w-16 h-16',
  glow = true,
}) => (
  <img
    src={LUNA_CAT_URL}
    alt="Біла кішка Луна"
    draggable={false}
    className={`object-contain select-none pointer-events-none ${
      glow ? 'drop-shadow-[0_4px_14px_rgba(244,220,161,0.42)]' : 'drop-shadow-[0_3px_6px_rgba(0,0,0,0.65)]'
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
            fillOpacity="0.2"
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
            fillOpacity="0.26"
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
            fillOpacity="0.24"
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
            fillOpacity="0.24"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="2" fill={stroke} />
        </svg>
      );
    case 'workshop':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="4.5" stroke={stroke} strokeWidth="1.5" fill={stroke} fillOpacity="0.22" />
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
            fillOpacity="0.2"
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
          <circle cx="12" cy="7" r="3.5" fill={c} fillOpacity="0.9" />
          <circle cx="7" cy="13" r="3.5" fill={c} fillOpacity="0.74" />
          <circle cx="17" cy="13" r="3.5" fill={c} fillOpacity="0.74" />
          <circle cx="12" cy="16.5" r="2.8" fill={c} />
          <circle cx="12" cy="12" r="2" fill="#ECD29B" />
        </svg>
      );
    case 'owl':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M7 6l2 2h6l2-2 1 6a6 6 0 0 1-12 0l1-6z" fill={c} fillOpacity="0.94" />
          <circle cx="9.8" cy="11.5" r="1.6" fill="#182230" />
          <circle cx="14.2" cy="11.5" r="1.6" fill="#182230" />
          <path d="M11.2 13.5h1.6l-.8 1.5z" fill="#D4AF6A" />
        </svg>
      );
    case 'butterfly':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 12C9 6 3 6 4 11c0 3 4 4 8 1z" fill={c} fillOpacity="0.92" />
          <path d="M12 12c3-6 9-6 8-1 0 3-4 4-8 1z" fill={c} fillOpacity="0.92" />
          <path d="M12 12c-3 2-5 6-3 8 2 1 3-3 3-8z" fill={c} fillOpacity="0.72" />
          <path d="M12 12c3 2 5 6 3 8-2 1-3-3-3-8z" fill={c} fillOpacity="0.72" />
          <path d="M12 6v13" stroke="#EFE7D8" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'stag':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M8 10L5 5M6 7L4 8M16 10l3-5M18 7l2 1" stroke={c} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M8 10h8l-1 6-3 4-3-4-1-6z" fill={c} fillOpacity="0.9" stroke={c} strokeWidth="1" />
          <circle cx="10.2" cy="13.5" r="0.9" fill="#0B1017" />
          <circle cx="13.8" cy="13.5" r="0.9" fill="#0B1017" />
        </svg>
      );
  }
};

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
      className={`transition-all duration-150 ${used ? 'opacity-25 grayscale' : ''} ${
        selected
          ? 'scale-110 -translate-y-0.5 drop-shadow-[0_0_16px_rgba(244,220,161,0.8)]'
          : 'drop-shadow-[0_6px_8px_rgba(0,0,0,0.72)]'
      }`}
    >
      <defs>
        <linearGradient id={`dieTop_${uid}`} x1="15" y1="8" x2="85" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isEclipse ? '#4E3C6B' : '#FCF6EA'} />
          <stop offset="55%" stopColor={isEclipse ? '#271E38' : '#E9DCBF'} />
          <stop offset="100%" stopColor={isEclipse ? '#151020' : '#C9B387'} />
        </linearGradient>
        <linearGradient id={`dieSide_${uid}`} x1="0" y1="76" x2="0" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isEclipse ? '#191227' : '#9B8356'} />
          <stop offset="100%" stopColor={isEclipse ? '#0A0710' : '#65512F'} />
        </linearGradient>
      </defs>
      <rect
        x="8"
        y="16"
        width="84"
        height="76"
        rx="18"
        fill={`url(#dieSide_${uid})`}
        stroke={selected ? '#FFF5D1' : '#6E5832'}
        strokeWidth="2.5"
      />
      <rect
        x="8"
        y="6"
        width="84"
        height="74"
        rx="18"
        fill={`url(#dieTop_${uid})`}
        stroke={selected ? '#FFF4CE' : isEclipse ? '#C79EE5' : '#D8B979'}
        strokeWidth={selected ? '4.5' : '2.2'}
      />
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
      {pips[value].map(([cx, cy], idx) => (
        <g key={idx}>
          <circle cx={cx} cy={cy + 1.2} r="8.2" fill={isEclipse ? '#ECD29B' : '#2F251A'} fillOpacity="0.35" />
          <circle
            cx={cx}
            cy={cy}
            r="7.8"
            fill={isEclipse ? '#ECD29B' : '#3C2D1C'}
            stroke={isEclipse ? '#A379BC' : '#A08452'}
            strokeWidth="1.3"
          />
          <circle cx={cx - 2} cy={cy - 2} r="1.8" fill={isEclipse ? '#FFF8DE' : '#7C6440'} fillOpacity="0.48" />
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

/** Transparent PNG tile miniature used in Market, Reserve, and Modals */
export const TileChipContent: React.FC<{ tile: Tile; compact?: boolean }> = ({
  tile,
  compact = false,
}) => {
  const zm = ZONES[tile.zone];
  const imgSize = compact ? 'w-10 h-10' : 'w-12 h-12';

  return (
    <div className="relative flex flex-col items-center justify-center w-full h-full">
      <img
        src={getZoneArtUrl(tile.zone)}
        alt={zm.name}
        draggable={false}
        className={`${imgSize} object-contain pointer-events-none select-none drop-shadow-[0_3px_5px_rgba(0,0,0,0.75)]`}
      />
      {tile.zone === 'greenhouse' && tile.floraKind && (
        <span className="absolute -bottom-0.5 right-0 px-1 rounded-full bg-[#091C15]/95 border border-[#55BD99]/85 text-[9px] font-serif-deco font-bold leading-tight flex items-center gap-0.5 text-[#D8F9EC]">
          <FloraIconSVG kind={tile.floraKind} className="w-2.5 h-2.5" />
          {tile.floraCount}
        </span>
      )}
      {tile.zone === 'hall' && tile.hallKind && (
        <span className="absolute -bottom-0.5 px-1 rounded bg-[#0C1219]/95 border border-[#C5D1DD]/75 text-[8.5px] font-bold text-[#F0F5FA] leading-tight">
          {getHallShortLabel(tile.hallKind)}
        </span>
      )}
      {tile.zone === 'knowledge' && tile.knowledgeId && (
        <span className="absolute -bottom-0.5 px-1 rounded bg-[#2A0B13]/95 border border-[#E38FA0]/80 text-[8.5px] font-serif-deco font-bold text-[#FCE3E8] leading-tight">
          {tile.knowledgeId}
        </span>
      )}
    </div>
  );
};

/**
 * Reusable true hexagonal sculpted tile button matching the approved mockup!
 * Used in Market Sectors, Eclipse Market, and Reserve Dock.
 */
export const HexTileButton: React.FC<{
  tile: Tile;
  size?: 'sm' | 'md' | 'lg';
  highlighted?: boolean;
  selected?: boolean;
  dimmed?: boolean;
  badgeText?: string;
  onClick?: (e: React.MouseEvent) => void;
  onInspect?: (e: React.MouseEvent) => void;
  title?: string;
}> = ({
  tile,
  size = 'md',
  highlighted = false,
  selected = false,
  dimmed = false,
  badgeText,
  onClick,
  onInspect,
  title,
}) => {
  const zm = ZONES[tile.zone];
  const dims =
    size === 'sm'
      ? { outer: 'w-[54px] h-[58px]', inner: 'w-[49px] h-[53px]', compact: true }
      : size === 'lg'
        ? { outer: 'w-[74px] h-[80px]', inner: 'w-[68px] h-[74px]', compact: false }
        : { outer: 'w-[64px] h-[70px]', inner: 'w-[58px] h-[64px]', compact: true };

  return (
    <div
      className={`relative inline-flex items-center justify-center transition-transform duration-150 ${
        selected
          ? 'scale-110 z-10'
          : highlighted
            ? 'hover:scale-105'
            : 'hover:scale-[1.03]'
      } ${dimmed ? 'opacity-80' : ''}`}
    >
      {/* Double-bevel metallic gold outer hex rim */}
      <div
        className={`${dims.outer} hex-tile-clip p-[2.5px] flex items-center justify-center shadow-[0_6px_14px_rgba(0,0,0,0.72)]`}
        style={{
          background: selected
            ? 'linear-gradient(155deg, #FFF5D1, #D4AF6A 55%, #FFF2C4)'
            : highlighted
              ? 'linear-gradient(155deg, #F5E0A0, #B98F3E 55%, #ECD29B)'
              : 'linear-gradient(155deg, #D9BB79, #6E5629 60%, #9E7E42)',
        }}
      >
        <button
          onClick={onClick}
          title={title ?? zm.name}
          className={`${dims.inner} hex-tile-clip flex items-center justify-center cursor-pointer relative overflow-hidden`}
          style={{
            background: `radial-gradient(circle at 36% 28%, ${zm.fill}, ${zm.fillDark} 76%, #06090F 100%)`,
          }}
        >
          <TileChipContent tile={tile} compact={dims.compact} />
        </button>
      </div>

      {/* Round gold-rimmed badge (e.g., sector die number 2/4/5) */}
      {badgeText && (
        <span
          className="absolute -bottom-0.5 -right-0.5 min-w-[20px] h-[20px] px-1 rounded-full bg-[#090E16] border-[1.5px] border-[#E7C982] text-[#FFF3C4] font-serif-deco font-bold text-[11px] flex items-center justify-center shadow-md pointer-events-none"
        >
          {badgeText}
        </span>
      )}

      {/* Tiny round info trigger */}
      {onInspect && (
        <button
          onClick={onInspect}
          title="Опис плитки"
          className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#090E16]/95 border border-[#D4AF6A]/70 text-[#ECD29B] text-[9px] font-bold flex items-center justify-center cursor-pointer hover:bg-[#1E2A3C]"
        >
          i
        </button>
      )}
    </div>
  );
};
