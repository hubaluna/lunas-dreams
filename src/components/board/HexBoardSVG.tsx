import React, { useMemo } from 'react';
import { ZONES, FLORA_META } from './hexBoardHelpers';
import {
  axialToPixel,
  computeClosedRegionLinks,
  computeRegionOuterEdges,
  getConnectedObservatories,
  getPointyHexVertices,
} from '../../engine/hexMath';
import { getMapById } from '../../engine/maps';
import type { ActionPreview, MapHexTemplate, PlayerState, Tile, ZoneType } from '../../engine/types';
import { getHallShortLabel, getZoneArtUrl } from '../art/ArtIcons';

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

const STONE_PALETTE: Record<ZoneType, { hi: string; mid: string; lo: string; etch: string }> = {
  observatory: { hi: '#A8863F', mid: '#6F5421', lo: '#2E210A', etch: '#F4DBA0' },
  greenhouse: { hi: '#276B53', mid: '#144434', lo: '#071E16', etch: '#7ADBB8' },
  pool: { hi: '#22597E', mid: '#123853', lo: '#071826', etch: '#7BC3F0' },
  hall: { hi: '#7E8A96', mid: '#48525C', lo: '#1E242B', etch: '#E0EAF2' },
  workshop: { hi: '#6D4A82', mid: '#3D264D', lo: '#190E21', etch: '#D2AEEB' },
  knowledge: { hi: '#8A2D3E', mid: '#501522', lo: '#21070C', etch: '#F094A8' },
};

function hexPointsAttr(cx: number, cy: number, size: number): string {
  return getPointyHexVertices(cx, cy, size)
    .map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`)
    .join(' ');
}

function renderZoneEtch(hex: MapHexTemplate, cx: number, cy: number, color: string) {
  const s = 0.58;
  switch (hex.zone) {
    case 'observatory':
      return (
        <g opacity="0.32" transform={`translate(${cx}, ${cy + 13}) scale(${s})`}>
          <path d="M-13 6h26M-9 6v-7a9 9 0 0 1 18 0v7M0-9l9-8" stroke={color} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'greenhouse':
      return (
        <g opacity="0.34" transform={`translate(${cx}, ${cy + 13}) scale(${s})`}>
          <path d="M0 9c0-9 5-15 11-17-1 9-5 14-11 17zM0 9c0-8-5-13-11-14 1 8 5 12 11 14z" stroke={color} strokeWidth="2.2" fill="none" />
        </g>
      );
    case 'pool':
      return (
        <g opacity="0.38" transform={`translate(${cx}, ${cy + 13}) scale(${s})`}>
          <path d="M-12 4c4-3 8-3 12 0s8 3 12 0" stroke={color} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M-7-4c3-2 5-2 8 0" stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'hall':
      return (
        <g opacity="0.32" transform={`translate(${cx}, ${cy + 13}) scale(${s})`}>
          <path d="M0-10l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7z" stroke={color} strokeWidth="2" fill="none" />
        </g>
      );
    case 'workshop':
      return (
        <g opacity="0.34" transform={`translate(${cx}, ${cy + 13}) scale(${s})`}>
          <circle cx="0" cy="0" r="6" stroke={color} strokeWidth="2.2" fill="none" />
          <path d="M0-11v4M0 7v4M-11 0h4M7 0h4" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
    case 'knowledge':
      return (
        <g opacity="0.36" transform={`translate(${cx}, ${cy + 13}) scale(${s})`}>
          <path d="M0-9l9 9-9 9-9-9 9-9z" stroke={color} strokeWidth="2.2" fill="none" />
        </g>
      );
  }
}

function renderBuiltMiniature(tile: Tile, cx: number, cy: number) {
  const artUrl = getZoneArtUrl(tile.zone);
  const isPool = tile.zone === 'pool';
  const imgSize = isPool ? 64 : 62;
  const imgY = isPool ? cy - 30 : cy - 34;

  return (
    <g pointerEvents="none">
      {/* Grounded contact shadow so miniature sits physically on the stone hex */}
      <ellipse
        cx={cx}
        cy={cy + 15}
        rx={isPool ? 22 : 20}
        ry={isPool ? 9 : 8}
        fill="#000000"
        fillOpacity={isPool ? 0.28 : 0.48}
      />

      {/* True transparent RGBA PNG miniature (NO black square, NO blend hack!) */}
      <image
        href={artUrl}
        x={cx - imgSize / 2}
        y={imgY}
        width={imgSize}
        height={imgSize}
        preserveAspectRatio="xMidYMid meet"
      />

      {/* Crisp small badge for Greenhouse count / Hall effect / Knowledge ID */}
      {tile.zone === 'greenhouse' && tile.floraKind && (
        <g transform={`translate(${cx}, ${cy + 22})`}>
          <rect
            x="-15"
            y="-8"
            width="30"
            height="15"
            rx="7.5"
            fill="#071913"
            fillOpacity="0.95"
            stroke={FLORA_META[tile.floraKind].color}
            strokeWidth="1.2"
          />
          <text
            x="0"
            y="0"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#E8FBF4"
            fontSize="10"
            fontWeight="700"
            className="font-serif-deco"
          >
            ×{tile.floraCount ?? 2}
          </text>
        </g>
      )}
      {tile.zone === 'hall' && tile.hallKind && (
        <g transform={`translate(${cx}, ${cy + 22})`}>
          <rect
            x="-18"
            y="-8"
            width="36"
            height="15"
            rx="5"
            fill="#0C1117"
            fillOpacity="0.95"
            stroke="#C5D1DD"
            strokeWidth="1.1"
          />
          <text
            x="0"
            y="0"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#F0F5FA"
            fontSize="8.8"
            fontWeight="700"
          >
            {getHallShortLabel(tile.hallKind)}
          </text>
        </g>
      )}
      {tile.zone === 'knowledge' && tile.knowledgeId && (
        <g transform={`translate(${cx}, ${cy + 22})`}>
          <rect
            x="-16"
            y="-8"
            width="32"
            height="15"
            rx="5"
            fill="#260A11"
            fillOpacity="0.96"
            stroke="#E38FA0"
            strokeWidth="1.1"
          />
          <text
            x="0"
            y="0"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#FCE3E8"
            fontSize="9.8"
            fontWeight="700"
            className="font-serif-deco"
          >
            {tile.knowledgeId}
          </text>
        </g>
      )}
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
  const uid = `b${player.id}_${compact ? 'c' : 'f'}`;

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

    const pad = 28;
    const vb = `${(minX - pad).toFixed(1)} ${(minY - pad).toFixed(1)} ${(maxX - minX + pad * 2).toFixed(1)} ${(maxY - minY + pad * 2 + 12).toFixed(1)}`;
    const edges = computeRegionOuterEdges(mapDef.hexes, HEX_SIZE);
    const links = computeClosedRegionLinks(mapDef.hexes, player.closedRegions, HEX_SIZE);
    const obs = getConnectedObservatories(mapDef.hexes, player.placedTiles).edges;
    return { viewBox: vb, positions: pos, outerEdges: edges, closedLinks: links, obsEdges: obs };
  }, [mapDef, player.closedRegions, player.placedTiles]);

  const builtCount = Object.keys(player.placedTiles).length;

  return (
    <div className="flex flex-col h-full">
      {/* Ultra-minimal floating caption */}
      <div className="flex items-center justify-between px-2 py-1 text-[11px]">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className="text-sm leading-none"
            style={{ color: player.id === 0 ? '#ECD29B' : '#CFE1F2' }}
          >
            {player.id === 0 ? '☾' : '◉'}
          </span>
          <span className="font-serif-deco font-bold text-sm sm:text-[15px] tracking-wide text-[#F4ECDE] truncate">
            {title ?? player.name}
          </span>
          <span className="text-[10px] text-[#8E99A8] truncate">· {mapDef.name}</span>
          {isActive && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#F4DCA1] shadow-[0_0_8px_#F4DCA1] shrink-0" />
          )}
        </div>
        <div className="flex items-center gap-2 text-[10px] text-[#B0BAC6] shrink-0">
          <span>{builtCount}/37</span>
          <span className="text-[#D2AEEB]">✦{player.dust}</span>
          <span className="text-[#ECD29B]">●{player.coins}</span>
        </div>
      </div>

      {/* Sculpted 3D Art Deco hex board floating over astrolabe engravings */}
      <div
        className={`relative flex-1 flex items-center justify-center ${
          compact ? 'min-h-[260px]' : 'min-h-[340px]'
        }`}
      >
        <svg
          viewBox={viewBox}
          className="w-full h-full max-h-[66vh] select-none touch-manipulation"
          role="img"
          aria-label={`Карта ${mapDef.name} гравця ${player.name}`}
        >
          <defs>
            {/* Metallic antique brass stroke gradient for double-gold region borders */}
            <linearGradient id={`brassStroke_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F7E4A6" />
              <stop offset="32%" stopColor="#C9A252" />
              <stop offset="68%" stopColor="#8A692D" />
              <stop offset="100%" stopColor="#EAD086" />
            </linearGradient>

            {/* Real procedural stone/marble texture filter */}
            <filter id={`stoneTex_${uid}`} x="0%" y="0%" width="100%" height="100%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.065 0.085"
                numOctaves="3"
                seed="7"
                result="noise"
              />
              <feColorMatrix
                type="matrix"
                in="noise"
                values="0 0 0 0 1  0 0 0 0 0.96  0 0 0 0 0.88  0 0 0 0.14 0"
                result="tintNoise"
              />
              <feBlend mode="overlay" in="SourceGraphic" in2="tintNoise" />
            </filter>

            {/* Deep ambient plinth drop shadow */}
            <filter id={`plinthShadow_${uid}`} x="-12%" y="-12%" width="124%" height="128%">
              <feDropShadow dx="0" dy="14" stdDeviation="12" floodColor="#000000" floodOpacity="0.82" />
            </filter>

            {/* Starlight constellation glow */}
            <filter id={`goldGlow_${uid}`} x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="2.6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Rich multi-stop inlaid stone gradients for empty & built hexes */}
            {(['observatory', 'greenhouse', 'pool', 'hall', 'workshop', 'knowledge'] as const).map(
              (z) => (
                <radialGradient
                  key={`e_${z}`}
                  id={`hexStoneEmpty_${uid}_${z}`}
                  cx="34%"
                  cy="26%"
                  r="82%"
                >
                  <stop offset="0%" stopColor={STONE_PALETTE[z].hi} stopOpacity="0.96" />
                  <stop offset="56%" stopColor={STONE_PALETTE[z].mid} stopOpacity="0.98" />
                  <stop offset="100%" stopColor={STONE_PALETTE[z].lo} stopOpacity="1" />
                </radialGradient>
              ),
            )}
            {(['observatory', 'greenhouse', 'pool', 'hall', 'workshop', 'knowledge'] as const).map(
              (z) => (
                <radialGradient
                  key={`b_${z}`}
                  id={`hexStoneBuilt_${uid}_${z}`}
                  cx="42%"
                  cy="30%"
                  r="80%"
                >
                  <stop offset="0%" stopColor={ZONES[z].border} stopOpacity="0.45" />
                  <stop offset="50%" stopColor={STONE_PALETTE[z].mid} stopOpacity="0.96" />
                  <stop offset="100%" stopColor={STONE_PALETTE[z].lo} stopOpacity="1" />
                </radialGradient>
              ),
            )}
          </defs>

          {/* Subtle engraved astrolabe compass rings behind the board */}
          <g pointerEvents="none" opacity={isActive ? 0.52 : 0.28}>
            <circle cx="0" cy="0" r="286" fill="none" stroke="#D4AF6A" strokeOpacity="0.22" strokeWidth="1" />
            <circle cx="0" cy="0" r="298" fill="none" stroke="#D4AF6A" strokeOpacity="0.14" strokeWidth="0.9" strokeDasharray="3 7" />
            <circle cx="0" cy="0" r="306" fill="none" stroke="#D4AF6A" strokeOpacity="0.09" strokeWidth="0.8" />
            {Array.from({ length: 12 }, (_, idx) => {
              const a = (idx * 30 * Math.PI) / 180;
              return (
                <line
                  key={idx}
                  x1={Math.cos(a) * 282}
                  y1={Math.sin(a) * 282}
                  x2={Math.cos(a) * 294}
                  y2={Math.sin(a) * 294}
                  stroke="#D4AF6A"
                  strokeOpacity={idx % 3 === 0 ? 0.45 : 0.2}
                  strokeWidth={idx % 3 === 0 ? 1.5 : 1}
                />
              );
            })}
          </g>

          {/* 3D extruded stone slab base beneath the entire 37-hex board */}
          <g transform="translate(0, 10)" filter={`url(#plinthShadow_${uid})`} pointerEvents="none">
            {mapDef.hexes.map((hex) => {
              const p = positions.get(hex.id)!;
              return (
                <polygon
                  key={`base_${hex.id}`}
                  points={hexPointsAttr(p.x, p.y, HEX_SIZE + 1.5)}
                  fill="#05080D"
                  stroke="#3E3019"
                  strokeWidth="1.2"
                />
              );
            })}
          </g>

          {/* Subtle gold outer shelf lip */}
          <g transform="translate(0, 4)" pointerEvents="none">
            {mapDef.hexes.map((hex) => {
              const p = positions.get(hex.id)!;
              return (
                <polygon
                  key={`lip_${hex.id}`}
                  points={hexPointsAttr(p.x, p.y, HEX_SIZE + 1)}
                  fill="#17120A"
                  stroke="#6F572C"
                  strokeWidth="0.9"
                />
              );
            })}
          </g>

          {/* Hex tiles */}
          <g>
            {mapDef.hexes.map((hex) => {
              const p = positions.get(hex.id)!;
              const verts = getPointyHexVertices(p.x, p.y, HEX_SIZE - 2.4);
              const placed = player.placedTiles[hex.id];
              const legal = legalHexMap?.get(hex.id);
              const isConfirm = confirmHexId === hex.id;
              const isClosed = player.closedRegions.includes(hex.regionId);
              const pal = STONE_PALETTE[hex.zone];

              // Pointy-top bevel highlights: top-left lit (3->4->5->0), bottom-right shadow (0->1->2->3)
              const topLeftPts = `${verts[3].x.toFixed(1)},${verts[3].y.toFixed(1)} ${verts[4].x.toFixed(1)},${verts[4].y.toFixed(1)} ${verts[5].x.toFixed(1)},${verts[5].y.toFixed(1)} ${verts[0].x.toFixed(1)},${verts[0].y.toFixed(1)}`;
              const botRightPts = `${verts[0].x.toFixed(1)},${verts[0].y.toFixed(1)} ${verts[1].x.toFixed(1)},${verts[1].y.toFixed(1)} ${verts[2].x.toFixed(1)},${verts[2].y.toFixed(1)} ${verts[3].x.toFixed(1)},${verts[3].y.toFixed(1)}`;

              return (
                <g
                  key={hex.id}
                  onClick={() => onHexClick?.(hex, placed)}
                  className={onHexClick && (legal || placed) ? 'cursor-pointer' : ''}
                >
                  {/* Stone hex fill with procedural marble noise texture */}
                  <polygon
                    points={hexPointsAttr(p.x, p.y, HEX_SIZE - 1.1)}
                    fill={
                      placed
                        ? `url(#hexStoneBuilt_${uid}_${hex.zone})`
                        : `url(#hexStoneEmpty_${uid}_${hex.zone})`
                    }
                    filter={`url(#stoneTex_${uid})`}
                    stroke={
                      isConfirm
                        ? '#FFF5CE'
                        : legal
                          ? '#F4DCA1'
                          : isClosed
                            ? '#D4AF6A'
                            : 'rgba(12, 16, 22, 0.88)'
                    }
                    strokeWidth={isConfirm ? 3.2 : legal ? 2.4 : 1.1}
                  />

                  {/* Subtle 3D carved bevel (recessed for empty, raised for built!) */}
                  <polyline
                    points={topLeftPts}
                    fill="none"
                    stroke={placed ? 'rgba(255,244,214,0.38)' : 'rgba(0,0,0,0.46)'}
                    strokeWidth={placed ? 1.6 : 1.8}
                    strokeLinejoin="round"
                    pointerEvents="none"
                  />
                  <polyline
                    points={botRightPts}
                    fill="none"
                    stroke={placed ? 'rgba(0,0,0,0.62)' : 'rgba(255,244,214,0.2)'}
                    strokeWidth={placed ? 1.8 : 1.2}
                    strokeLinejoin="round"
                    pointerEvents="none"
                  />

                  {/* Delicate inner frame hairline */}
                  <polygon
                    points={hexPointsAttr(p.x, p.y, HEX_SIZE - 5.2)}
                    fill="none"
                    stroke={isClosed ? '#F4DCA1' : '#D4AF6A'}
                    strokeOpacity={isClosed ? 0.36 : 0.14}
                    strokeWidth="0.8"
                    pointerEvents="none"
                  />

                  {/* Legal target pulsing gold glow */}
                  {legal && !placed && (
                    <polygon
                      points={hexPointsAttr(p.x, p.y, HEX_SIZE - 4)}
                      fill={isConfirm ? '#F4DCA1' : '#D4AF6A'}
                      fillOpacity={isConfirm ? 0.36 : 0.18}
                      stroke="#FFF3C4"
                      strokeWidth={isConfirm ? 2.2 : 1.3}
                      strokeDasharray={isConfirm ? undefined : '4 3'}
                      className="animate-gold-pulse"
                    />
                  )}

                  {placed ? (
                    renderBuiltMiniature(placed, p.x, p.y)
                  ) : (
                    <>
                      {renderZoneEtch(hex, p.x, p.y, pal.etch)}
                      <text
                        x={p.x}
                        y={p.y - 3}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={legal ? '#FFF9E5' : '#F4E5C5'}
                        fontSize="27"
                        fontWeight="600"
                        className="font-serif-deco"
                        style={{
                          textShadow: '0 2px 5px rgba(0,0,0,0.92), 0 0 1px rgba(0,0,0,1)',
                        }}
                      >
                        {hex.dieValue}
                      </text>
                    </>
                  )}

                  {/* Score preview badge for legal placements */}
                  {legal && !placed && (
                    <g transform={`translate(${p.x}, ${p.y + (compact ? 19 : 21)})`}>
                      <rect
                        x="-22"
                        y="-9"
                        width="44"
                        height="17"
                        rx="8.5"
                        fill={legal.preview.willCloseRegion ? '#D4AF6A' : '#090E15'}
                        stroke="#F4DCA1"
                        strokeWidth="1.2"
                      />
                      <text
                        x="0"
                        y="0"
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={legal.preview.willCloseRegion ? '#0B1017' : '#F4DCA1'}
                        fontSize="9.5"
                        fontWeight="700"
                      >
                        {legal.preview.totalPoints > 0 ? `+${legal.preview.totalPoints}` : 'OK'}
                        {legal.dustCost > 0 ? ` ·${legal.dustCost}✦` : ''}
                      </text>
                    </g>
                  )}

                  {/* Starting hex tiny gold crown star */}
                  {hex.isStart && (
                    <circle
                      cx={p.x}
                      cy={p.y - 30}
                      r="3"
                      fill="#FFF3C4"
                      stroke="#7D5E26"
                      strokeWidth="1"
                    />
                  )}
                </g>
              );
            })}
          </g>

          {/* Closed region starlight constellation lines */}
          <g pointerEvents="none">
            {closedLinks.map((lnk, idx) => (
              <g key={`cl_${idx}`}>
                <line
                  x1={lnk.x1}
                  y1={lnk.y1}
                  x2={lnk.x2}
                  y2={lnk.y2}
                  stroke="#FFEBA8"
                  strokeWidth="1.5"
                  strokeOpacity="0.65"
                  strokeDasharray="3 4"
                />
                <circle cx={(lnk.x1 + lnk.x2) / 2} cy={(lnk.y1 + lnk.y2) / 2} r="1.8" fill="#FFF3C4" opacity="0.8" />
              </g>
            ))}
          </g>

          {/* Connected Observatory luminous golden constellation bridges */}
          <g pointerEvents="none">
            {obsEdges.map((edge, idx) => {
              const p1 = positions.get(edge.from);
              const p2 = positions.get(edge.to);
              if (!p1 || !p2) return null;
              return (
                <g key={`obs_${idx}`}>
                  <line
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="#FFE8A3"
                    strokeWidth="2.8"
                    filter={`url(#goldGlow_${uid})`}
                  />
                  <circle cx={p1.x} cy={p1.y} r="3" fill="#FFF7DC" />
                  <circle cx={p2.x} cy={p2.y} r="3" fill="#FFF7DC" />
                </g>
              );
            })}
          </g>

          {/* Razor-sharp 3-pass jewelers' double antique-gold outer region inlay borders */}
          <g pointerEvents="none" strokeLinecap="square" strokeLinejoin="miter">
            {/* Pass 1: Recessed obsidian channel */}
            {outerEdges.map((e, i) => (
              <line
                key={`b1_${i}`}
                x1={e.x1}
                y1={e.y1}
                x2={e.x2}
                y2={e.y2}
                stroke="#06090F"
                strokeWidth="5.4"
              />
            ))}
            {/* Pass 2: Metallic antique brass band */}
            {outerEdges.map((e, i) => (
              <line
                key={`b2_${i}`}
                x1={e.x1}
                y1={e.y1}
                x2={e.x2}
                y2={e.y2}
                stroke={`url(#brassStroke_${uid})`}
                strokeWidth="3.2"
              />
            ))}
            {/* Pass 3: Inner dark hairline splitting brass into a true DOUBLE gold rim! */}
            {outerEdges.map((e, i) => (
              <line
                key={`b3_${i}`}
                x1={e.x1}
                y1={e.y1}
                x2={e.x2}
                y2={e.y2}
                stroke="#0A0F16"
                strokeWidth="1.05"
              />
            ))}
          </g>
        </svg>
      </div>
    </div>
  );
};
