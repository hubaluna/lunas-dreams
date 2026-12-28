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
import type { ActionPreview, MapHexTemplate, PlayerState, Tile } from '../../engine/types';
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

function hexPointsAttr(cx: number, cy: number, size: number): string {
  return getPointyHexVertices(cx, cy, size)
    .map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`)
    .join(' ');
}

function renderZoneEtch(hex: MapHexTemplate, cx: number, cy: number, color: string) {
  const s = 0.56;
  switch (hex.zone) {
    case 'observatory':
      return (
        <g opacity="0.4" transform={`translate(${cx}, ${cy + 14}) scale(${s})`}>
          <path d="M-12 6h24M-9 6v-7a9 9 0 0 1 18 0v7M0-9l8-7" stroke={color} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'greenhouse':
      return (
        <g opacity="0.42" transform={`translate(${cx}, ${cy + 14}) scale(${s})`}>
          <path d="M0 9c0-9 5-15 11-17-1 9-5 14-11 17zM0 9c0-8-5-13-11-14 1 8 5 12 11 14z" stroke={color} strokeWidth="2.2" fill="none" />
        </g>
      );
    case 'pool':
      return (
        <g opacity="0.44" transform={`translate(${cx}, ${cy + 14}) scale(${s})`}>
          <path d="M-12 4c4-3 8-3 12 0s8 3 12 0" stroke={color} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M-7-4c3-2 5-2 8 0" stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'hall':
      return (
        <g opacity="0.38" transform={`translate(${cx}, ${cy + 14}) scale(${s})`}>
          <path d="M0-10l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7z" stroke={color} strokeWidth="2" fill="none" />
        </g>
      );
    case 'workshop':
      return (
        <g opacity="0.4" transform={`translate(${cx}, ${cy + 14}) scale(${s})`}>
          <circle cx="0" cy="0" r="6" stroke={color} strokeWidth="2.2" fill="none" />
          <path d="M0-11v4M0 7v4M-11 0h4M7 0h4" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
    case 'knowledge':
      return (
        <g opacity="0.42" transform={`translate(${cx}, ${cy + 14}) scale(${s})`}>
          <path d="M0-9l9 9-9 9-9-9 9-9z" stroke={color} strokeWidth="2.2" fill="none" />
        </g>
      );
  }
}

function renderBuiltMiniature(tile: Tile, hexId: string, cx: number, cy: number) {
  const artUrl = getZoneArtUrl(tile.zone);
  const isPool = tile.zone === 'pool';
  const clipId = `hexClip_${hexId.replace(',', '_')}`;
  const imgSize = isPool ? 78 : 76;

  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <polygon points={hexPointsAttr(cx, cy, HEX_SIZE - 4)} />
        </clipPath>
      </defs>

      {/* Real painterly illustrated miniature clipped inside hex */}
      <image
        href={artUrl}
        x={cx - imgSize / 2}
        y={cy - imgSize / 2}
        width={imgSize}
        height={imgSize}
        clipPath={`url(#${clipId})`}
        preserveAspectRatio="xMidYMid slice"
        style={isPool ? undefined : { mixBlendMode: 'lighten' }}
      />

      {/* Crisp small badge for Greenhouse count / Hall effect / Knowledge ID */}
      {tile.zone === 'greenhouse' && tile.floraKind && (
        <g transform={`translate(${cx}, ${cy + 21})`}>
          <rect
            x="-16"
            y="-8.5"
            width="32"
            height="16"
            rx="8"
            fill="#0A1D16"
            fillOpacity="0.92"
            stroke={FLORA_META[tile.floraKind].color}
            strokeWidth="1.2"
          />
          <text
            x="0"
            y="0"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#E8FBF4"
            fontSize="10.5"
            fontWeight="700"
            className="font-serif-deco"
          >
            ×{tile.floraCount ?? 2}
          </text>
        </g>
      )}
      {tile.zone === 'hall' && tile.hallKind && (
        <g transform={`translate(${cx}, ${cy + 21})`}>
          <rect
            x="-19"
            y="-8.5"
            width="38"
            height="16"
            rx="6"
            fill="#10161D"
            fillOpacity="0.94"
            stroke="#C2CEDA"
            strokeWidth="1.1"
          />
          <text
            x="0"
            y="0"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#F0F5FA"
            fontSize="9"
            fontWeight="700"
          >
            {getHallShortLabel(tile.hallKind)}
          </text>
        </g>
      )}
      {tile.zone === 'knowledge' && tile.knowledgeId && (
        <g transform={`translate(${cx}, ${cy + 21})`}>
          <rect
            x="-17"
            y="-8.5"
            width="34"
            height="16"
            rx="6"
            fill="#2B0C14"
            fillOpacity="0.94"
            stroke="#E08B9C"
            strokeWidth="1.1"
          />
          <text
            x="0"
            y="0"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#FCE3E8"
            fontSize="10"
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

    const pad = 18;
    const vb = `${(minX - pad).toFixed(1)} ${(minY - pad).toFixed(1)} ${(maxX - minX + pad * 2).toFixed(1)} ${(maxY - minY + pad * 2).toFixed(1)}`;
    const edges = computeRegionOuterEdges(mapDef.hexes, HEX_SIZE);
    const links = computeClosedRegionLinks(mapDef.hexes, player.closedRegions, HEX_SIZE);
    const obs = getConnectedObservatories(mapDef.hexes, player.placedTiles).edges;
    return { viewBox: vb, positions: pos, outerEdges: edges, closedLinks: links, obsEdges: obs };
  }, [mapDef, player.closedRegions, player.placedTiles]);

  const builtCount = Object.keys(player.placedTiles).length;

  return (
    <div className="flex flex-col h-full">
      {/* Ultra-minimal floating caption (no heavy box framing!) */}
      <div className="flex items-center justify-between px-2 py-1 text-[11px]">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className="text-sm leading-none"
            style={{ color: player.id === 0 ? '#ECD29B' : '#CFE1F2' }}
          >
            {player.id === 0 ? '☾' : '◉'}
          </span>
          <span className="font-serif-deco font-bold text-sm tracking-wide text-[#F3EBDC] truncate">
            {title ?? player.name}
          </span>
          <span className="text-[10px] text-[#8E99A8] truncate">
            · {mapDef.name}
          </span>
          {isActive && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#ECD29B] shadow-[0_0_8px_#ECD29B] shrink-0" />
          )}
        </div>
        <div className="flex items-center gap-2 text-[10px] text-[#A8B2BF] shrink-0">
          <span>{builtCount}/37</span>
          <span>✦{player.dust}</span>
          <span>●{player.coins}</span>
        </div>
      </div>

      {/* Pure floating 37-hex constellation board over celestial backdrop */}
      <div
        className={`relative flex-1 flex items-center justify-center ${
          compact ? 'min-h-[250px]' : 'min-h-[340px]'
        }`}
      >
        <svg
          viewBox={viewBox}
          className="w-full h-full max-h-[64vh] select-none touch-manipulation drop-shadow-[0_18px_40px_rgba(0,0,0,0.75)]"
          role="img"
          aria-label={`Карта ${mapDef.name} гравця ${player.name}`}
        >
          <defs>
            {(['observatory', 'greenhouse', 'pool', 'hall', 'workshop', 'knowledge'] as const).map(
              (z) => (
                <radialGradient key={z} id={`hexGrad_empty_${z}`} cx="38%" cy="32%" r="76%">
                  <stop offset="0%" stopColor={ZONES[z].fill} stopOpacity="0.82" />
                  <stop offset="68%" stopColor={ZONES[z].fillDark} stopOpacity="0.96" />
                  <stop offset="100%" stopColor="#090D14" stopOpacity="1" />
                </radialGradient>
              ),
            )}
            {(['observatory', 'greenhouse', 'pool', 'hall', 'workshop', 'knowledge'] as const).map(
              (z) => (
                <radialGradient key={z} id={`hexGrad_built_${z}`} cx="50%" cy="42%" r="72%">
                  <stop offset="0%" stopColor={ZONES[z].fill} stopOpacity="0.55" />
                  <stop offset="100%" stopColor={ZONES[z].fillDark} stopOpacity="0.98" />
                </radialGradient>
              ),
            )}
            <filter id="goldGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="2.8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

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
                  points={hexPointsAttr(p.x, p.y, HEX_SIZE - 1.4)}
                  fill={
                    placed
                      ? `url(#hexGrad_built_${hex.zone})`
                      : `url(#hexGrad_empty_${hex.zone})`
                  }
                  stroke={
                    isConfirm
                      ? '#FFF3C4'
                      : legal
                        ? '#F2D99D'
                        : isClosed
                          ? '#E5C67E'
                          : 'rgba(212, 175, 106, 0.28)'
                  }
                  strokeWidth={isConfirm ? 3.5 : legal ? 2.8 : 1.15}
                />

                {/* Recessed inner bevel line */}
                {!placed && (
                  <polygon
                    points={hexPointsAttr(p.x, p.y, HEX_SIZE - 5.5)}
                    fill="none"
                    stroke="#000000"
                    strokeOpacity="0.32"
                    strokeWidth="1.2"
                    pointerEvents="none"
                  />
                )}

                {/* Legal target pulsing gold glow */}
                {legal && !placed && (
                  <polygon
                    points={hexPointsAttr(p.x, p.y, HEX_SIZE - 4.2)}
                    fill={isConfirm ? '#F2D99D' : '#D4AF6A'}
                    fillOpacity={isConfirm ? 0.34 : 0.16}
                    stroke="#FFF1C2"
                    strokeWidth={isConfirm ? 2.2 : 1.3}
                    strokeDasharray={isConfirm ? undefined : '4 3'}
                    className="animate-gold-pulse"
                  />
                )}

                {placed ? (
                  renderBuiltMiniature(placed, hex.id, p.x, p.y)
                ) : (
                  <>
                    {renderZoneEtch(hex, p.x, p.y, zm.border)}
                    <text
                      x={p.x}
                      y={p.y - 3}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={legal ? '#FFF8E0' : '#F3E5C5'}
                      fontSize="27"
                      fontWeight="600"
                      className="font-serif-deco"
                      style={{
                        textShadow: '0 2px 6px rgba(0,0,0,0.85)',
                      }}
                    >
                      {hex.dieValue}
                    </text>
                  </>
                )}

                {/* Score preview pill on legal target */}
                {legal && !placed && (
                  <g transform={`translate(${p.x}, ${p.y + (compact ? 19 : 21)})`}>
                    <rect
                      x="-22"
                      y="-9"
                      width="44"
                      height="17"
                      rx="8.5"
                      fill={legal.preview.willCloseRegion ? '#D4AF6A' : '#0A0F16'}
                      stroke="#F2D99D"
                      strokeWidth="1.3"
                    />
                    <text
                      x="0"
                      y="0"
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={legal.preview.willCloseRegion ? '#0B1017' : '#F2D99D'}
                      fontSize="9.5"
                      fontWeight="700"
                    >
                      {legal.preview.totalPoints > 0 ? `+${legal.preview.totalPoints}` : 'OK'}
                      {legal.dustCost > 0 ? ` ·${legal.dustCost}✦` : ''}
                    </text>
                  </g>
                )}

                {/* Starting hex tiny star marker */}
                {hex.isStart && (
                  <circle cx={p.x} cy={p.y - 29} r="3" fill="#FFF3C4" stroke="#8C7244" strokeWidth="1" />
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
              stroke="#FFEBB0"
              strokeWidth="1.6"
              strokeOpacity="0.65"
              strokeDasharray="3 4"
              pointerEvents="none"
            />
          ))}

          {/* Connected Observatory golden constellation bridges */}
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
                stroke="#FFE8A3"
                strokeWidth="2.6"
                filter="url(#goldGlow)"
                pointerEvents="none"
              />
            );
          })}

          {/* Double antique-gold outer borders around every region cluster */}
          <g pointerEvents="none">
            {outerEdges.map((e, i) => (
              <line
                key={`bo_${i}`}
                x1={e.x1}
                y1={e.y1}
                x2={e.x2}
                y2={e.y2}
                stroke="#070B11"
                strokeWidth="6.2"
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
                stroke={isActive ? '#E5C67E' : '#BFA060'}
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            ))}
          </g>
        </svg>
      </div>
    </div>
  );
};
