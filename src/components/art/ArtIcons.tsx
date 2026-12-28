import React from 'react';
import type { DieValue, FloraKind, HallKind, Tile, ZoneType } from '../../engine/types';
import { ESSENCE_NAMES, FLORA_META, ZONES } from '../../engine/catalog';

/** Sleek, noble Art Deco illustration of the white cat Luna (adult fine-art style) */
export const LunaCatSVG: React.FC<{ className?: string; glow?: boolean }> = ({
  className = 'w-14 h-14',
  glow = true,
}) => (
  <svg viewBox="0 0 120 100" className={className} fill="none" aria-label="Біла кішка Луна">
    <defs>
      <radialGradient id="lunaHalo" cx="50%" cy="48%" r="48%">
        <stop offset="0%" stopColor="#F8F2E6" stopOpacity="0.45" />
        <stop offset="65%" stopColor="#D4AF6A" stopOpacity="0.16" />
        <stop offset="100%" stopColor="#D4AF6A" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="lunaFur" x1="20" y1="15" x2="95" y2="85" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="55%" stopColor="#ECE6DA" />
        <stop offset="100%" stopColor="#CFC6B7" />
      </linearGradient>
    </defs>
    {glow && <circle cx="60" cy="52" r="46" fill="url(#lunaHalo)" />}
    {/* Subtle crescent behind Luna */}
    <path
      d="M66 14a34 34 0 1 0 32 45 27 27 0 1 1-32-45z"
      stroke="#D4AF6A"
      strokeWidth="1.2"
      fill="#D4AF6A"
      fillOpacity="0.14"
    />
    {/* Graceful curved tail */}
    <path
      d="M84 68c11-4 17-12 15-21-1-5-4-7-7-5-2 2-1 6-1 9 0 7-4 11-11 12"
      stroke="#C9BFA9"
      strokeWidth="5.2"
      strokeLinecap="round"
      fill="none"
    />
    <path
      d="M84 68c11-4 17-12 15-21-1-5-4-7-7-5-2 2-1 6-1 9 0 7-4 11-11 12"
      stroke="url(#lunaFur)"
      strokeWidth="3.6"
      strokeLinecap="round"
      fill="none"
    />
    {/* Body & haunches */}
    <path
      d="M42 78h40c4 0 6-3 5-7-2-8-6-16-14-19-8-3-16-4-22-9-3-3-4-8-5-13l-1-6-5 6c-3-1-6-1-9 0l-5-6-1 7c-2 4-1 9 2 13 3 4 4 8 3 14-1 6 1 13 4 17 2 2 4 3 8 3z"
      fill="url(#lunaFur)"
      stroke="#B5AA97"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
    {/* Front leg line */}
    <path d="M40 53c1 9 1 18 1 25" stroke="#B7AC9A" strokeWidth="1.2" strokeLinecap="round" />
    {/* Regal collar with tiny gold moon pendant */}
    <path d="M31 44c5 3 11 4 16 1" stroke="#D4AF6A" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="38.5" cy="48.5" r="2.1" fill="#ECD29B" />
    {/* Refined eyes (almond-shaped, calm noble expression) */}
    <ellipse cx="32.5" cy="35" rx="1.7" ry="1.15" fill="#2A4252" />
    <ellipse cx="41.5" cy="35" rx="1.7" ry="1.15" fill="#2A4252" />
    {/* Tiny nose & ear inner hints */}
    <path d="M36 38.5h2l-1 1.3z" fill="#C99E9E" />
    <path d="M27.5 29.5l1-4.5 3.2 3.2" fill="#E3C7C1" fillOpacity="0.65" />
    <path d="M46.5 29.5l-1-4.5-3.2 3.2" fill="#E3C7C1" fillOpacity="0.65" />
  </svg>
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
            fillOpacity="0.22"
            strokeLinejoin="round"
          />
          <path
            d="M12 20c0-6-4-10-8-11 1 6 4 9 8 11z"
            stroke={stroke}
            strokeWidth="1.5"
            fill={stroke}
            fillOpacity="0.14"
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
            fillOpacity="0.2"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="2" fill={stroke} />
        </svg>
      );
    case 'workshop':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="4.5" stroke={stroke} strokeWidth="1.5" fill={stroke} fillOpacity="0.18" />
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
          <circle cx="12" cy="7" r="3.5" fill={c} fillOpacity="0.85" />
          <circle cx="7" cy="13" r="3.5" fill={c} fillOpacity="0.7" />
          <circle cx="17" cy="13" r="3.5" fill={c} fillOpacity="0.7" />
          <circle cx="12" cy="16.5" r="2.8" fill={c} fillOpacity="0.95" />
          <circle cx="12" cy="12" r="2" fill="#ECD29B" />
        </svg>
      );
    case 'owl':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M7 6l2 2h6l2-2 1 6a6 6 0 0 1-12 0l1-6z" fill={c} fillOpacity="0.88" />
          <circle cx="9.8" cy="11.5" r="1.6" fill="#182230" />
          <circle cx="14.2" cy="11.5" r="1.6" fill="#182230" />
          <path d="M11.2 13.5h1.6l-.8 1.5z" fill="#D4AF6A" />
        </svg>
      );
    case 'butterfly':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 12C9 6 3 6 4 11c0 3 4 4 8 1z" fill={c} fillOpacity="0.85" />
          <path d="M12 12c3-6 9-6 8-1 0 3-4 4-8 1z" fill={c} fillOpacity="0.85" />
          <path d="M12 12c-3 2-5 6-3 8 2 1 3-3 3-8z" fill={c} fillOpacity="0.65" />
          <path d="M12 12c3 2 5 6 3 8-2 1-3-3-3-8z" fill={c} fillOpacity="0.65" />
          <path d="M12 6v13" stroke="#EFE7D8" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'stag':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path
            d="M8 10L5 5M6 7L4 8M16 10l3-5M18 7l2 1"
            stroke={c}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M8 10h8l-1 6-3 4-3-4-1-6z"
            fill={c}
            fillOpacity="0.82"
            stroke={c}
            strokeWidth="1"
          />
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

/** Ivory-and-gold sculpted die face */
export const DieFaceSVG: React.FC<{
  value: DieValue;
  size?: number;
  used?: boolean;
  selected?: boolean;
  isEclipse?: boolean;
}> = ({ value, size = 44, used = false, selected = false, isEclipse = false }) => {
  const pips: Record<DieValue, Array<[number, number]>> = {
    1: [[50, 50]],
    2: [
      [30, 30],
      [70, 70],
    ],
    3: [
      [30, 30],
      [50, 50],
      [70, 70],
    ],
    4: [
      [30, 30],
      [70, 30],
      [30, 70],
      [70, 70],
    ],
    5: [
      [30, 30],
      [70, 30],
      [50, 50],
      [30, 70],
      [70, 70],
    ],
    6: [
      [30, 26],
      [70, 26],
      [30, 50],
      [70, 50],
      [30, 74],
      [70, 74],
    ],
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`transition-transform duration-150 ${used ? 'opacity-30 grayscale' : ''} ${
        selected ? 'scale-105 drop-shadow-[0_0_12px_rgba(236,210,155,0.65)]' : ''
      }`}
    >
      <defs>
        <linearGradient id={`dieBg_${isEclipse ? 'e' : 'n'}`} x1="0" y1="0" x2="100" y2="100">
          <stop offset="0%" stopColor={isEclipse ? '#2D243C' : '#F4EBDC'} />
          <stop offset="100%" stopColor={isEclipse ? '#130F1D' : '#CBB994'} />
        </linearGradient>
      </defs>
      <rect
        x="6"
        y="6"
        width="88"
        height="88"
        rx="20"
        fill={`url(#dieBg_${isEclipse ? 'e' : 'n'})`}
        stroke={selected ? '#F7E3A8' : isEclipse ? '#C79EE5' : '#A98B52'}
        strokeWidth={selected ? '6' : '3.5'}
      />
      <rect
        x="14"
        y="14"
        width="72"
        height="72"
        rx="13"
        fill="none"
        stroke={isEclipse ? '#D4AF6A' : '#8C7244'}
        strokeOpacity="0.35"
        strokeWidth="1.5"
      />
      {pips[value].map(([cx, cy], idx) => (
        <circle
          key={idx}
          cx={cx}
          cy={cy}
          r="9"
          fill={isEclipse ? '#ECD29B' : '#2C2318'}
          stroke={isEclipse ? '#A379BC' : '#8C7244'}
          strokeWidth="1.5"
        />
      ))}
    </svg>
  );
};

/** Small hexagonal crystal representing a Star Essence (1..6) */
export const EssenceGemSVG: React.FC<{ value: DieValue; size?: number }> = ({
  value,
  size = 20,
}) => {
  const { color } = ESSENCE_NAMES[value];
  return (
    <span
      className="inline-flex items-center justify-center rounded-full font-serif-deco font-bold text-[#0B1017] shadow-sm"
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, Math.round(size * 0.58)),
        background: `radial-gradient(circle at 35% 30%, #ffffff, ${color} 68%, #101620 120%)`,
        border: `1px solid ${color}`,
      }}
      title={`${ESSENCE_NAMES[value].name} (${value})`}
    >
      {value}
    </span>
  );
};

/** Tile chip content renderer used in market, reserve, and modals */
export const TileChipContent: React.FC<{ tile: Tile; compact?: boolean }> = ({
  tile,
  compact = false,
}) => {
  const zm = ZONES[tile.zone];
  return (
    <div className="flex flex-col items-center justify-center text-center leading-tight gap-0.5">
      {tile.zone === 'greenhouse' && tile.floraKind ? (
        <>
          <FloraIconSVG kind={tile.floraKind} className={compact ? 'w-4 h-4' : 'w-5 h-5'} />
          <span
            className={`font-serif-deco font-bold ${compact ? 'text-[11px]' : 'text-xs'}`}
            style={{ color: zm.text }}
          >
            ×{tile.floraCount}
          </span>
        </>
      ) : tile.zone === 'hall' && tile.hallKind ? (
        <>
          <ZoneIconSVG zone="hall" className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
          <span
            className={`font-semibold tracking-tight ${compact ? 'text-[8.5px]' : 'text-[10px]'}`}
            style={{ color: zm.text }}
          >
            {getHallShortLabel(tile.hallKind)}
          </span>
        </>
      ) : tile.zone === 'knowledge' && tile.knowledgeId ? (
        <>
          <ZoneIconSVG zone="knowledge" className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
          <span
            className={`font-serif-deco font-bold ${compact ? 'text-[10px]' : 'text-xs'}`}
            style={{ color: zm.text }}
          >
            {tile.knowledgeId}
          </span>
        </>
      ) : (
        <>
          <ZoneIconSVG zone={tile.zone} className={compact ? 'w-4 h-4' : 'w-5 h-5'} />
          {!compact && (
            <span className="text-[9px] uppercase tracking-wider" style={{ color: zm.text }}>
              {zm.shortName}
            </span>
          )}
        </>
      )}
    </div>
  );
};
