import React, { useMemo } from 'react';
import { ZONES, FLORA_META, getHallShortLabelFallback } from './hexBoardHelpers';
import {
  axialToPixel,
  computeClosedRegionLinks,
  computeRegionOuterEdges,
  getConnectedObservatories,
  getPointyHexVertices,
} from '../../engine/hexMath';
import { getMapById } from '../../engine/maps';
import type { ActionPreview, MapHexTemplate, PlayerState, Tile } from '../../engine/types';
import { getHallShortLabel } from '../art/ArtIcons';

interface HexBoardSVGProps {
  player: PlayerState;
  isActive?: boolean;
  compact?: boolean;
  legalHexMap?: Map<string, { preview: ActionPreview; dustCost: number; neededValue: number }>;
  confirmHexId?: string | null;
  onHexClick?: (hex: MapHexTemplate, placedTile: Tile | undefined) => void;
  title?: string;
}

const HEX_SIZE = 44;

function hexPointsAttr(cx: number, cy: number, size: number): string {
  return getPointyHexVertices(cx, cy, size)
    .map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`)
    .join(' ');
}

function renderZoneEtch(hex: MapHexTemplate, cx: number, cy: number, color: string) {
  const s = 0.55;
  switch (hex.zone) {
    case 'observatory':
      return (
        <g opacity="0.34" transform={`translate(${cx}, ${cy + 14}) scale(${s})`}>
          <path d="M-12 6h24M-9 6v-7a9 9 0 0 1 18 0v7M0-9l8-7" stroke={color} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'greenhouse':
      return (
        <g opacity="0.34" transform={`translate(${cx}, ${cy + 14}) scale(${s})`}>
          <path d="M0 9c0-9 5-15 11-17-1 9-5 14-11 17zM0 9c0-8-5-13-11-14 1 8 5 12 11 14z" stroke={color} strokeWidth="2.2" fill="none" />
        </g>
      );
    case 'pool':
      return (
        <g opacity="0.36" transform={`translate(${cx}, ${cy + 14}) scale(${s})`}>
          <path d="M-12 4c4-3 8-3 12 0s8 3 12 0" stroke={color} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M-7-4c3-2 5-2 8 0" stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'hall':
      return (
        <g opacity="0.32" transform={`translate(${cx}, ${cy + 14}) scale(${s})`}>
          <path d="M0-10l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7z" stroke={color} strokeWidth="2" fill="none" />
        </g>
      );
    case 'workshop':
      return (
        <g opacity="0.34" transform={`translate(${cx}, ${cy + 14}) scale(${s})`}>
          <circle cx="0" cy="0" r="6" stroke={color} strokeWidth="2.2" fill="none" />
          <path d="M0-11v4M0 7v4M-11 0h4M7 0h4" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
    case 'knowledge':
      return (
        <g opacity="0.34" transform={`translate(${cx}, ${cy + 14}) scale(${s})`}>
          <path d="M0-9l9 9-9 9-9-9 9-9z" stroke={color} strokeWidth="2.2" fill="none" />
        </g>
      );
  }
}

function renderBuiltEmblem(tile: Tile, cx: number, cy: number) {
  const zm = ZONES[tile.zone];
  if (tile.zone === 'observatory') {
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        <path
          d="M-15 11h30M-11 11V1a11 11 0 0 1 22 0v10"
          fill="#4A3A18"
          stroke="#F7E4B5"
          strokeWidth="2.2"
        />
        <path d="M-11 3h22" stroke="#D4AF6A" strokeWidth="1.6" />
        <path d="M0-10l9-8" stroke="#F7E4B5" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="10.5" cy="-19" r="2.6" fill="#FFF3CC" />
      </g>
    );
  }
  if (tile.zone === 'greenhouse') {
    const fc = tile.floraKind ? FLORA_META[tile.floraKind].color : '#B8ECDA';
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        <path
          d="M-13 9L0-13l13 22H-13z"
          fill="#153E32"
          stroke="#7FE0BE"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <circle cx="0" cy="-1" r="4.5" fill={fc} fillOpacity="0.92" />
        <text
          x="0"
          y="16"
          textAnchor="middle"
          fill="#E8FBF4"
          fontSize="12"
          fontWeight="700"
          className="font-serif-deco"
        >
          ×{tile.floraCount ?? 2}
        </text>
      </g>
    );
  }
  if (tile.zone === 'pool') {
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        <ellipse cx="0" cy="4" rx="16" ry="9" fill="#0F3047" stroke="#85C7EE" strokeWidth="2" />
        <path
          d="M4-15a9 9 0 1 0 7 14 7 7 0 1 1-7-14z"
          fill="#F4E7C5"
          stroke="#D4AF6A"
          strokeWidth="1.1"
        />
        <path d="M-9 5c3-2 6-2 9 0s6 2 9 0" stroke="#9DD6F7" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </g>
    );
  }
  if (tile.zone === 'hall') {
    const lbl = tile.hallKind ? getHallShortLabel(tile.hallKind) : getHallShortLabelFallback();
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        <path
          d="M0-18l5 10 10 5-10 5-5 10-5-10-10-5 10-5 5-10z"
          fill="#37414C"
          stroke="#DCE4EC"
          strokeWidth="1.6"
        />
        <rect x="-19" y="1" width="38" height="15" rx="4" fill="#151C24" stroke="#B4C0CC" strokeWidth="1.1" />
        <text
          x="0"
          y="12"
          textAnchor="middle"
          fill="#F0F5FA"
          fontSize="9.5"
          fontWeight="700"
        >
          {lbl}
        </text>
      </g>
    );
  }
  if (tile.zone === 'workshop') {
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        <circle cx="-4" cy="-2" r="9" fill="#3B2548" stroke="#D3B1EC" strokeWidth="2" />
        <circle cx="-4" cy="-2" r="3" fill="#D3B1EC" />
        <circle cx="9" cy="8" r="6" fill="#2A1934" stroke="#D3B1EC" strokeWidth="1.6" />
        <circle cx="9" cy="8" r="2" fill="#ECD29B" />
      </g>
    );
  }
  // knowledge
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      <path d="M0-17l13 13-13 13-13-13L0-17z" fill="#47131E" stroke="#E08B9C" strokeWidth="1.8" />
      <text
        x="0"
        y="0"
        textAnchor="middle"
        dominantBaseline="central"
        fill="#FCE3E8"
        fontSize="12"
        fontWeight="700"
        className="font-serif-deco"
      >
        {tile.knowledgeId ?? '◈'}
      </text>
      <circle cx="0" cy="14" r="2" fill={zm.border} />
    </g>
  );
}

export const HexBoardSVG: React.FC<HexBoardSVGProps> = ({
  player,
  isActive = false,
  compact = false,
  legalHexMap,
  confirmHexId,
  onHexClick,
  title,
}) => {
  const mapDef = getMapById(player.mapId);

  const { viewBox, positions, outerEdges, closedLinks, obsEdges } = useMemo(() => {
    const pos = new Map<string, { x: number; y: number }>();
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const h of mapDef.hexes) {
      const p = axialToPixel(h.q, h.r, HEX_SIZE);
      pos.set(h.id, p);
      minX = Math.min(minX, p.x - HEX_SIZE);
      maxX = Math.max(maxX, p.x + HEX_SIZE);
      minY = Math.min(minY, p.y - HEX_SIZE);
      maxY = Math.max(maxY, p.y + HEX_SIZE);
    }

    const pad = 22;
    const vb = `${(minX - pad).toFixed(1)} ${(minY - pad).toFixed(1)} ${(maxX - minX + pad * 2).toFixed(1)} ${(maxY - minY + pad * 2).toFixed(1)}`;
    const edges = computeRegionOuterEdges(mapDef.hexes, HEX_SIZE);
    const links = computeClosedRegionLinks(mapDef.hexes, player.closedRegions, HEX_SIZE);
    const obs = getConnectedObservatories(mapDef.hexes, player.placedTiles).edges;
    return { viewBox: vb, positions: pos, outerEdges: edges, closedLinks: links, obsEdges: obs };
  }, [mapDef, player.closedRegions, player.placedTiles]);

  const builtCount = Object.keys(player.placedTiles).length;

  return (
    <div
      className={`art-panel rounded-2xl flex flex-col overflow-hidden transition-all duration-200 ${
        isActive ? 'art-gold-frame' : 'opacity-95'
      }`}
    >
      {/* Board header bar */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[#D4AF6A]/20 bg-[#0D141E]/85">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="text-base leading-none"
            style={{ color: player.id === 0 ? '#ECD29B' : '#CFE1F2' }}
          >
            {player.id === 0 ? '☾' : '◉'}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-serif-deco font-bold text-sm sm:text-base tracking-wide truncate text-[#EFE7D8]">
                {title ?? player.name}
              </span>
              {isActive && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#D4AF6A]/20 text-[#ECD29B] border border-[#D4AF6A]/45 font-medium shrink-0">
                  Хід
                </span>
              )}
            </div>
            <div className="text-[10px] text-[#9FA8B3] truncate">
              {mapDef.name} · {builtCount}/37 · Закрито: {player.closedRegions.length}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="text-right">
            <div className="font-serif-deco font-bold text-lg leading-none text-[#ECD29B]">
              {player.vp}
            </div>
            <div className="text-[9px] uppercase tracking-wider text-[#9FA8B3]">очок</div>
          </div>
        </div>
      </div>

      {/* SVG Board */}
      <div className={`relative flex-1 flex items-center justify-center p-1 sm:p-2 ${compact ? 'min-h-[260px]' : 'min-h-[340px]'}`}>
        <svg
          viewBox={viewBox}
          className="w-full h-full max-h-[68vh] select-none touch-manipulation"
          role="img"
          aria-label={`Карта ${mapDef.name} гравця ${player.name}`}
        >
          <defs>
            {(['observatory', 'greenhouse', 'pool', 'hall', 'workshop', 'knowledge'] as const).map(
              (z) => (
                <radialGradient key={z} id={`hexGrad_empty_${z}`} cx="40%" cy="35%" r="72%">
                  <stop offset="0%" stopColor={ZONES[z].fill} stopOpacity="0.62" />
                  <stop offset="100%" stopColor={ZONES[z].fillDark} stopOpacity="0.96" />
                </radialGradient>
              ),
            )}
            {(['observatory', 'greenhouse', 'pool', 'hall', 'workshop', 'knowledge'] as const).map(
              (z) => (
                <radialGradient key={z} id={`hexGrad_built_${z}`} cx="38%" cy="30%" r="75%">
                  <stop offset="0%" stopColor={ZONES[z].border} stopOpacity="0.88" />
                  <stop offset="55%" stopColor={ZONES[z].fill} stopOpacity="0.96" />
                  <stop offset="100%" stopColor={ZONES[z].fillDark} stopOpacity="1" />
                </radialGradient>
              ),
            )}
            <filter id="goldGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="2.6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle engraved celestial rings behind board */}
          <circle cx="0" cy="0" r="240" fill="none" stroke="#D4AF6A" strokeOpacity="0.1" strokeWidth="1" />
          <circle cx="0" cy="0" r="262" fill="none" stroke="#D4AF6A" strokeOpacity="0.06" strokeWidth="1" strokeDasharray="4 8" />

          {/* Hex cells */}
          {mapDef.hexes.map((hex) => {
            const p = positions.get(hex.id)!;
            const placed = player.placedTiles[hex.id];
            const legal = legalHexMap?.get(hex.id);
            const isConfirm = confirmHexId === hex.id;
            const isClosed = player.closedRegions.includes(hex.regionId);
            const zm = ZONES[hex.zone];

            return (
              <g
                key={hex.id}
                onClick={() => onHexClick?.(hex, placed)}
                className={onHexClick && (legal || placed) ? 'cursor-pointer' : ''}
              >
                <polygon
                  points={hexPointsAttr(p.x, p.y, HEX_SIZE - 1.5)}
                  fill={
                    placed
                      ? `url(#hexGrad_built_${hex.zone})`
                      : `url(#hexGrad_empty_${hex.zone})`
                  }
                  stroke={
                    isConfirm
                      ? '#FFF3C4'
                      : legal
                        ? '#ECD29B'
                        : isClosed
                          ? '#D4AF6A'
                          : 'rgba(212, 175, 106, 0.25)'
                  }
                  strokeWidth={isConfirm ? 3.5 : legal ? 2.8 : 1.1}
                />

                {/* Legal target pulsing overlay */}
                {legal && !placed && (
                  <polygon
                    points={hexPointsAttr(p.x, p.y, HEX_SIZE - 4.5)}
                    fill={isConfirm ? '#ECD29B' : '#D4AF6A'}
                    fillOpacity={isConfirm ? 0.34 : 0.16}
                    stroke="#F7E4B5"
                    strokeWidth={isConfirm ? 2 : 1.2}
                    strokeDasharray={isConfirm ? undefined : '4 3'}
                    className="animate-gold-pulse"
                  />
                )}

                {placed ? (
                  renderBuiltEmblem(placed, p.x, p.y)
                ) : (
                  <>
                    {renderZoneEtch(hex, p.x, p.y, zm.border)}
                    <text
                      x={p.x}
                      y={p.y - 3}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={legal ? '#FFF6DB' : zm.text}
                      fontSize="26"
                      fontWeight="700"
                      className="font-serif-deco"
                      style={{
                        textShadow: '0 2px 6px rgba(0,0,0,0.65)',
                      }}
                    >
                      {hex.dieValue}
                    </text>
                  </>
                )}

                {/* Score preview badge for legal placements */}
                {legal && !placed && (
                  <g transform={`translate(${p.x}, ${p.y + (compact ? 18 : 20)})`}>
                    <rect
                      x="-22"
                      y="-9"
                      width="44"
                      height="17"
                      rx="8"
                      fill={legal.preview.willCloseRegion ? '#B58E43' : '#0B1017'}
                      stroke="#ECD29B"
                      strokeWidth="1.2"
                    />
                    <text
                      x="0"
                      y="0"
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={legal.preview.willCloseRegion ? '#0B1017' : '#ECD29B'}
                      fontSize="9.5"
                      fontWeight="700"
                    >
                      {legal.preview.totalPoints > 0 ? `+${legal.preview.totalPoints}` : 'OK'}
                      {legal.dustCost > 0 ? ` ·${legal.dustCost}П` : ''}
                    </text>
                  </g>
                )}

                {/* Starting hex tiny crown dot */}
                {hex.isStart && (
                  <circle cx={p.x} cy={p.y - 28} r="3" fill="#FFF3C4" stroke="#8C7244" strokeWidth="1" />
                )}
              </g>
            );
          })}

          {/* Closed region constellation links */}
          {closedLinks.map((lnk, idx) => (
            <line
              key={`cl_${idx}`}
              x1={lnk.x1}
              y1={lnk.y1}
              x2={lnk.x2}
              y2={lnk.y2}
              stroke="#F7E4B5"
              strokeWidth="1.5"
              strokeOpacity="0.6"
              strokeDasharray="3 4"
              pointerEvents="none"
            />
          ))}

          {/* Connected Observatory golden constellation lines */}
          {obsEdges.map((edge, idx) => {
            const p1 = positions.get(edge.from);
            const p2 = positions.get(edge.to);
            if (!p1 || !p2) return null;
            return (
              <line
                key={`obs_${idx}`}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke="#FFE7A3"
                strokeWidth="2.4"
                filter="url(#goldGlow)"
                pointerEvents="none"
              />
            );
          })}

          {/* Double antique-gold outer borders around each region */}
          <g pointerEvents="none">
            {outerEdges.map((e, i) => (
              <line
                key={`bo_${i}`}
                x1={e.x1}
                y1={e.y1}
                x2={e.x2}
                y2={e.y2}
                stroke="#0B1017"
                strokeWidth="5.2"
                strokeLinecap="round"
              />
            ))}
            {outerEdges.map((e, i) => (
              <line
                key={`bg_${i}`}
                x1={e.x1}
                y1={e.y1}
                x2={e.x2}
                y2={e.y2}
                stroke="#D4AF6A"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
            ))}
          </g>
        </svg>
      </div>

      {/* Compact resource strip under each board for split-view visibility */}
      <div className="flex items-center justify-between px-3 py-1.5 text-[11px] bg-[#0B1017]/80 border-t border-[#D4AF6A]/15 text-[#CBD3DD]">
        <div className="flex items-center gap-2.5">
          <span title="Зоряний пил">
            <span className="text-[#C49AE2]">✦</span> {player.dust}
          </span>
          <span title="Місячні монети">
            <span className="text-[#ECD29B]">●</span> {player.coins}
          </span>
          <span title="Кабінети Знань">
            <span className="text-[#E07A8E]">◈</span> {player.knowledgeIds.length}
          </span>
        </div>
        <div className="flex items-center gap-1 text-[10px] text-[#9FA8B3]">
          Резерв: {player.reserve.filter(Boolean).length}/3
        </div>
      </div>
    </div>
  );
};
