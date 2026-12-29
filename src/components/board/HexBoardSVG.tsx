import React, { useMemo, useState } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';
import { KNOWLEDGE_DEFS, ZONES, FLORA_META } from '../../engine/catalog';
import {
  axialToPixel,
  computeClosedRegionLinks,
  computeRegionOuterEdges,
  getConnectedObservatories,
  getPointyHexVertices,
} from '../../engine/hexMath';
import { getMapById } from '../../engine/maps';
import type { ActionPreview, DieValue, MapHexTemplate, PlayerState, Tile, ZoneType } from '../../engine/types';
import {
  BOARD_PLAQUE_URL,
  EssenceGemSVG,
  getTileArtUrl,
  getTileMicroLabel,
  MoonCoinSVG,
  StarDustSVG,
} from '../art/ArtIcons';

interface HexBoardSVGProps {
  player: PlayerState;
  isActive?: boolean;
  compact?: boolean;
  legalHexMap?: Map<string, { preview: ActionPreview; dustCost: number; neededValue: number }>;
  confirmHexId?: string | null;
  onHexClick?: (hex: MapHexTemplate, placedTile: Tile | undefined) => void;
  onInspectKnowledge?: (knowledgeId: string) => void;
  title?: string;
}

const HEX_SIZE = 44;

const STONE_PALETTE: Record<ZoneType, { hi: string; mid: string; lo: string; rim: string; etch: string }> = {
  observatory: { hi: '#B99242', mid: '#785A21', lo: '#2D2009', rim: '#F5D993', etch: '#FCE6B2' },
  greenhouse: { hi: '#2B755B', mid: '#144938', lo: '#061D15', rim: '#62CFA8', etch: '#8AE5C3' },
  pool: { hi: '#25618A', mid: '#113A57', lo: '#061726', rim: '#6BBBF0', etch: '#91D1FA' },
  hall: { hi: '#8793A0', mid: '#4D5864', lo: '#1C2229', rim: '#D5E0EB', etch: '#EBF2F8' },
  workshop: { hi: '#754F8C', mid: '#402751', lo: '#190D22', rim: '#C79AE3', etch: '#DFC0F2' },
  knowledge: { hi: '#943143', mid: '#531523', lo: '#20060B', rim: '#E3788E', etch: '#F7A8B8' },
};

function hexPointsAttr(cx: number, cy: number, size: number): string {
  return getPointyHexVertices(cx, cy, size)
    .map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`)
    .join(' ');
}

function renderZoneEtch(hex: MapHexTemplate, cx: number, cy: number, color: string) {
  const s = 0.48;
  switch (hex.zone) {
    case 'observatory':
      return (
        <g opacity="0.5" transform={`translate(${cx}, ${cy + 20}) scale(${s})`}>
          <path d="M-13 6h26M-9 6v-7a9 9 0 0 1 18 0v7M0-9l9-8" stroke={color} strokeWidth="2.6" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'greenhouse':
      return (
        <g opacity="0.52" transform={`translate(${cx}, ${cy + 20}) scale(${s})`}>
          <path d="M0 9c0-9 5-15 11-17-1 9-5 14-11 17zM0 9c0-8-5-13-11-14 1 8 5 12 11 14z" stroke={color} strokeWidth="2.4" fill="none" />
        </g>
      );
    case 'pool':
      return (
        <g opacity="0.54" transform={`translate(${cx}, ${cy + 20}) scale(${s})`}>
          <path d="M-12 4c4-3 8-3 12 0s8 3 12 0" stroke={color} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M-7-4c3-2 5-2 8 0" stroke={color} strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'hall':
      return (
        <g opacity="0.48" transform={`translate(${cx}, ${cy + 20}) scale(${s})`}>
          <path d="M0-10l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7z" stroke={color} strokeWidth="2.2" fill="none" />
        </g>
      );
    case 'workshop':
      return (
        <g opacity="0.5" transform={`translate(${cx}, ${cy + 20}) scale(${s})`}>
          <circle cx="0" cy="0" r="6" stroke={color} strokeWidth="2.4" fill="none" />
          <path d="M0-11v4M0 7v4M-11 0h4M7 0h4" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    case 'knowledge':
      return (
        <g opacity="0.52" transform={`translate(${cx}, ${cy + 20}) scale(${s})`}>
          <path d="M0-9l9 9-9 9-9-9 9-9z" stroke={color} strokeWidth="2.4" fill="none" />
        </g>
      );
  }
}

function renderBuiltMiniature(tile: Tile, cx: number, cy: number) {
  const artUrl = getTileArtUrl(tile);
  const label = getTileMicroLabel(tile);
  const zm = ZONES[tile.zone];
  const isWide = tile.zone === 'pool' || tile.zone === 'greenhouse';
  const imgSize = isWide ? 60 : 58;
  const imgY = cy - 34;

  const badgeStroke =
    tile.zone === 'greenhouse' && tile.floraKind
      ? FLORA_META[tile.floraKind].color
      : zm.border;

  return (
    <g pointerEvents="none">
      {/* Grounded contact shadow so unique building sits physically on the stone hex */}
      <ellipse
        cx={cx}
        cy={cy + 14}
        rx={isWide ? 22 : 19}
        ry={8}
        fill="#000000"
        fillOpacity={0.55}
      />

      {/* Unique high-res transparent RGBA PNG miniature */}
      <image
        href={artUrl}
        x={cx - imgSize / 2}
        y={imgY}
        width={imgSize}
        height={imgSize}
        preserveAspectRatio="xMidYMid meet"
      />

      {/* Readable luxury micro-label plate beneath each building */}
      <g transform={`translate(${cx}, ${cy + 21})`}>
        <rect
          x="-27"
          y="-8.2"
          width="54"
          height="16"
          rx="8"
          fill="#070B11"
          fillOpacity="0.94"
          stroke={badgeStroke}
          strokeWidth="1.15"
        />
        <text
          x="0"
          y="0"
          textAnchor="middle"
          dominantBaseline="central"
          fill="#F6EEDC"
          fontSize="8.3"
          fontWeight="700"
        >
          {label.length > 10 ? `${label.slice(0, 9)}…` : label}
        </text>
      </g>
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
  onInspectKnowledge,
  title,
}) => {
  const mapDef = getMapById(player.mapId);
  const uid = `b${player.id}_${compact ? 'c' : 'f'}`;
  const [zoomed, setZoomed] = useState(false);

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

    const pad = 62;
    const vb = `${(minX - pad).toFixed(1)} ${(minY - pad).toFixed(1)} ${(maxX - minX + pad * 2).toFixed(1)} ${(maxY - minY + pad * 2).toFixed(1)}`;
    const edges = computeRegionOuterEdges(mapDef.hexes, HEX_SIZE);
    const links = computeClosedRegionLinks(mapDef.hexes, player.closedRegions, HEX_SIZE);
    const obs = getConnectedObservatories(mapDef.hexes, player.placedTiles).edges;
    return { viewBox: vb, positions: pos, outerEdges: edges, closedLinks: links, obsEdges: obs };
  }, [mapDef, player.closedRegions, player.placedTiles]);

  const builtCount = Object.keys(player.placedTiles).length;
  const soldList = ([1, 2, 3, 4, 5, 6] as DieValue[]).filter(
    (d) => (player.soldEssences[d] ?? 0) > 0,
  );

  return (
    <div
      className={`plaque-panel rounded-2xl flex flex-col overflow-hidden h-full transition-shadow duration-200 ${
        isActive ? 'art-gold-frame' : ''
      }`}
    >
      {/* Refined Board Header */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[#D4AF6A]/28 bg-gradient-to-b from-[#172131]/95 to-[#0B1018]/98">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="text-base leading-none drop-shadow-[0_0_8px_rgba(244,220,161,0.45)]"
            style={{ color: player.id === 0 ? '#F4DCA1' : '#D2E5F7' }}
          >
            {player.id === 0 ? '☾' : '◉'}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-serif-deco font-bold text-sm sm:text-base tracking-wide text-[#F5EDDF] truncate">
                {title ?? player.name}
              </span>
              {isActive && (
                <span className="w-2 h-2 rounded-full bg-[#F7E3A8] shadow-[0_0_8px_#F7E3A8] shrink-0" />
              )}
            </div>
            <div className="text-[10px] text-[#9FA8B3] truncate">
              {mapDef.name} · {builtCount}/37 · Регіони: {player.closedRegions.length}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 text-[11px] font-semibold text-[#E8D5F5]" title="Зоряний пил">
            <StarDustSVG size={15} />
            <span>{player.dust}</span>
          </div>
          <div className="flex items-center gap-1 text-[11px] font-semibold text-[#F7E3A8]" title="Місячні монети">
            <MoonCoinSVG size={15} />
            <span>{player.coins}</span>
          </div>
          {!compact && (
            <button
              onClick={() => setZoomed((z) => !z)}
              className="obsidian-button p-1.5 rounded-lg text-[#ECD29B] cursor-pointer"
              title={zoomed ? 'Звичайний масштаб' : 'Збільшити карту (1.35×)'}
            >
              {zoomed ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
      </div>

      {/* Deluxe Dual-Layer Marble & Brass Plaque with 37-Hex Constellation Board */}
      <div
        className={`relative flex-1 flex items-center justify-center bg-[#06090F] ${
          zoomed ? 'overflow-auto' : 'overflow-hidden'
        } ${compact ? 'min-h-[260px]' : 'min-h-[360px]'}`}
      >
        <svg
          viewBox={viewBox}
          className={`select-none touch-manipulation transition-all duration-200 ${
            zoomed
              ? 'w-[138%] max-w-none h-auto'
              : 'w-full h-full max-h-[65vh]'
          }`}
          role="img"
          aria-label={`Карта ${mapDef.name} гравця ${player.name}`}
        >
          <defs>
            {/* Plaque frame clip (crops out studio margin of generated board_plaque.jpg) */}
            <clipPath id={`plaqueClip_${uid}`}>
              <rect x="-310" y="-310" width="620" height="620" rx="28" />
            </clipPath>

            {/* Metallic antique brass stroke gradient for double-gold region borders */}
            <linearGradient id={`brassStroke_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FAF0C4" />
              <stop offset="28%" stopColor="#D6AE5A" />
              <stop offset="65%" stopColor="#896628" />
              <stop offset="100%" stopColor="#F2D78B" />
            </linearGradient>

            {/* Procedural stone/mineral noise texture */}
            <filter id={`stoneTex_${uid}`} x="0%" y="0%" width="100%" height="100%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.07 0.09"
                numOctaves="3"
                seed="11"
                result="noise"
              />
              <feColorMatrix
                type="matrix"
                in="noise"
                values="0 0 0 0 1  0 0 0 0 0.96  0 0 0 0 0.88  0 0 0 0.16 0"
                result="tintNoise"
              />
              <feBlend mode="overlay" in="SourceGraphic" in2="tintNoise" />
            </filter>

            {/* Starlight constellation glow */}
            <filter id={`goldGlow_${uid}`} x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="2.6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Sculpted circular die medallion fill */}
            <radialGradient id={`medallion_${uid}`} cx="38%" cy="32%" r="72%">
              <stop offset="0%" stopColor="#1B2330" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#070A10" stopOpacity="0.96" />
            </radialGradient>

            {/* Deep multi-stop gemstone stone gradients for empty & built hexes */}
            {(['observatory', 'greenhouse', 'pool', 'hall', 'workshop', 'knowledge'] as const).map(
              (z) => (
                <radialGradient
                  key={`e_${z}`}
                  id={`hexStoneEmpty_${uid}_${z}`}
                  cx="34%"
                  cy="24%"
                  r="85%"
                >
                  <stop offset="0%" stopColor={STONE_PALETTE[z].hi} stopOpacity="0.95" />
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
                  cy="26%"
                  r="82%"
                >
                  <stop offset="0%" stopColor={STONE_PALETTE[z].rim} stopOpacity="0.52" />
                  <stop offset="48%" stopColor={STONE_PALETTE[z].mid} stopOpacity="0.98" />
                  <stop offset="100%" stopColor={STONE_PALETTE[z].lo} stopOpacity="1" />
                </radialGradient>
              ),
            )}
          </defs>

          {/* PHYSICAL LUXURY MARBLE & BRASS PLAQUE BACKDROP */}
          <g clipPath={`url(#plaqueClip_${uid})`} pointerEvents="none">
            <image
              href={BOARD_PLAQUE_URL}
              x="-370"
              y="-370"
              width="740"
              height="740"
              preserveAspectRatio="xMidYMid slice"
              opacity={isActive ? 0.96 : 0.78}
            />
            {/* Calm inner shadow well so 37-hex colors read crisply */}
            <circle cx="0" cy="0" r="268" fill="#05080D" fillOpacity="0.48" />
          </g>

          {/* Delicate outer plaque brass rim highlight */}
          <rect
            x="-310"
            y="-310"
            width="620"
            height="620"
            rx="28"
            fill="none"
            stroke={`url(#brassStroke_${uid})`}
            strokeWidth="2.5"
            strokeOpacity="0.72"
            pointerEvents="none"
          />

          {/* 3D extruded base beneath entire 37-hex cluster */}
          <g transform="translate(0, 7)" pointerEvents="none">
            {mapDef.hexes.map((hex) => {
              const p = positions.get(hex.id)!;
              return (
                <polygon
                  key={`base_${hex.id}`}
                  points={hexPointsAttr(p.x, p.y, HEX_SIZE + 1.4)}
                  fill="#04060A"
                  fillOpacity="0.92"
                />
              );
            })}
          </g>

          {/* Hex sockets & raised built tiles */}
          <g>
            {mapDef.hexes.map((hex) => {
              const p = positions.get(hex.id)!;
              const verts = getPointyHexVertices(p.x, p.y, HEX_SIZE - 2.3);
              const placed = player.placedTiles[hex.id];
              const legal = legalHexMap?.get(hex.id);
              const isConfirm = confirmHexId === hex.id;
              const isClosed = player.closedRegions.includes(hex.regionId);
              const pal = STONE_PALETTE[hex.zone];

              const topLeftPts = `${verts[3].x.toFixed(1)},${verts[3].y.toFixed(1)} ${verts[4].x.toFixed(1)},${verts[4].y.toFixed(1)} ${verts[5].x.toFixed(1)},${verts[5].y.toFixed(1)} ${verts[0].x.toFixed(1)},${verts[0].y.toFixed(1)}`;
              const botRightPts = `${verts[0].x.toFixed(1)},${verts[0].y.toFixed(1)} ${verts[1].x.toFixed(1)},${verts[1].y.toFixed(1)} ${verts[2].x.toFixed(1)},${verts[2].y.toFixed(1)} ${verts[3].x.toFixed(1)},${verts[3].y.toFixed(1)}`;

              return (
                <g
                  key={hex.id}
                  onClick={() => onHexClick?.(hex, placed)}
                  className={onHexClick ? 'cursor-pointer' : ''}
                >
                  {/* Gemstone hex surface with subtle mineral noise */}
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
                        ? '#FFF6D4'
                        : legal
                          ? '#F5DFA2'
                          : isClosed
                            ? '#D4AF6A'
                            : 'rgba(6, 9, 14, 0.92)'
                    }
                    strokeWidth={isConfirm ? 3.2 : legal ? 2.5 : 1.15}
                  />

                  {/* Dual-layer 3D bevel: recessed socket when empty, raised convex tile when built */}
                  <polyline
                    points={topLeftPts}
                    fill="none"
                    stroke={placed ? 'rgba(255,248,224,0.48)' : 'rgba(0,0,0,0.58)'}
                    strokeWidth={placed ? 1.8 : 2.1}
                    strokeLinejoin="round"
                    pointerEvents="none"
                  />
                  <polyline
                    points={botRightPts}
                    fill="none"
                    stroke={placed ? 'rgba(0,0,0,0.72)' : 'rgba(255,244,214,0.22)'}
                    strokeWidth={placed ? 2.1 : 1.3}
                    strokeLinejoin="round"
                    pointerEvents="none"
                  />

                  {/* Delicate inner frame hairline */}
                  <polygon
                    points={hexPointsAttr(p.x, p.y, HEX_SIZE - 5.4)}
                    fill="none"
                    stroke={isClosed ? '#F4DCA1' : '#D4AF6A'}
                    strokeOpacity={isClosed ? 0.42 : 0.16}
                    strokeWidth="0.8"
                    pointerEvents="none"
                  />

                  {/* Legal target pulsing gold glow */}
                  {legal && !placed && (
                    <polygon
                      points={hexPointsAttr(p.x, p.y, HEX_SIZE - 4)}
                      fill={isConfirm ? '#F4DCA1' : '#D4AF6A'}
                      fillOpacity={isConfirm ? 0.36 : 0.2}
                      stroke="#FFF4CC"
                      strokeWidth={isConfirm ? 2.4 : 1.4}
                      strokeDasharray={isConfirm ? undefined : '4 3'}
                      className="animate-gold-pulse"
                    />
                  )}

                  {placed ? (
                    renderBuiltMiniature(placed, p.x, p.y)
                  ) : (
                    <>
                      {/* Recessed circular brass-enamel die medallion */}
                      <circle
                        cx={p.x}
                        cy={p.y - 4}
                        r="14.5"
                        fill={`url(#medallion_${uid})`}
                        stroke={legal ? '#FFF4CC' : pal.rim}
                        strokeOpacity={legal ? 0.95 : 0.58}
                        strokeWidth={legal ? 1.6 : 1.1}
                      />
                      <text
                        x={p.x}
                        y={p.y - 3.5}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={legal ? '#FFF9E5' : '#F6E8C8'}
                        fontSize="22"
                        fontWeight="700"
                        className="font-serif-deco"
                        style={{ textShadow: '0 1px 4px rgba(0,0,0,0.95)' }}
                      >
                        {hex.dieValue}
                      </text>
                      {renderZoneEtch(hex, p.x, p.y, pal.etch)}
                    </>
                  )}

                  {/* Score preview pill on legal target */}
                  {legal && !placed && (
                    <g transform={`translate(${p.x}, ${p.y + 21})`}>
                      <rect
                        x="-23"
                        y="-9"
                        width="46"
                        height="17"
                        rx="8.5"
                        fill={legal.preview.willCloseRegion ? '#E2BD6B' : '#080C12'}
                        stroke="#F7E3A8"
                        strokeWidth="1.25"
                      />
                      <text
                        x="0"
                        y="0"
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={legal.preview.willCloseRegion ? '#0B1017' : '#F7E3A8'}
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
                      cy={p.y - 31}
                      r="3.2"
                      fill="#FFF5CE"
                      stroke="#7D5E26"
                      strokeWidth="1.1"
                    />
                  )}
                </g>
              );
            })}
          </g>

          {/* Closed region starlight constellation links */}
          <g pointerEvents="none">
            {closedLinks.map((lnk, idx) => (
              <g key={`cl_${idx}`}>
                <line
                  x1={lnk.x1}
                  y1={lnk.y1}
                  x2={lnk.x2}
                  y2={lnk.y2}
                  stroke="#FFEBA8"
                  strokeWidth="1.6"
                  strokeOpacity="0.7"
                  strokeDasharray="3 4"
                />
                <circle
                  cx={(lnk.x1 + lnk.x2) / 2}
                  cy={(lnk.y1 + lnk.y2) / 2}
                  r="1.9"
                  fill="#FFF4CE"
                />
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
                    strokeWidth="2.9"
                    filter={`url(#goldGlow_${uid})`}
                  />
                  <circle cx={p1.x} cy={p1.y} r="3.2" fill="#FFF8DE" />
                  <circle cx={p2.x} cy={p2.y} r="3.2" fill="#FFF8DE" />
                </g>
              );
            })}
          </g>

          {/* Razor-sharp 3-pass jewelers' double antique-gold region inlay borders */}
          <g pointerEvents="none" strokeLinecap="square" strokeLinejoin="miter">
            {outerEdges.map((e, i) => (
              <line key={`b1_${i}`} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke="#05080D" strokeWidth="5.6" />
            ))}
            {outerEdges.map((e, i) => (
              <line
                key={`b2_${i}`}
                x1={e.x1}
                y1={e.y1}
                x2={e.x2}
                y2={e.y2}
                stroke={`url(#brassStroke_${uid})`}
                strokeWidth="3.3"
              />
            ))}
            {outerEdges.map((e, i) => (
              <line key={`b3_${i}`} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke="#090E15" strokeWidth="1.05" />
            ))}
          </g>
        </svg>
      </div>

      {/* Board Footer: Active Knowledge Artifacts & Sold Essences */}
      <div className="px-2.5 py-1.5 border-t border-[#D4AF6A]/22 bg-[#080C13]/95 flex flex-wrap items-center justify-between gap-1.5 min-h-[32px]">
        <div className="flex items-center gap-1 flex-wrap">
          {player.knowledgeIds.length === 0 ? (
            <span className="text-[10px] text-[#677280]">Артефакти Знань: ще немає</span>
          ) : (
            player.knowledgeIds.map((kId) => {
              const def = KNOWLEDGE_DEFS[kId];
              if (!def) return null;
              return (
                <button
                  key={kId}
                  onClick={() => onInspectKnowledge?.(kId)}
                  className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-semibold border cursor-pointer transition hover:brightness-125 ${
                    def.kind === 'endgame'
                      ? 'bg-[#2C141A] border-[#E3B76D]/65 text-[#F6DFA2]'
                      : 'bg-[#2B1018] border-[#DA6F84]/65 text-[#FAD0D9]'
                  }`}
                  title={`${def.name}: ${def.description}`}
                >
                  {def.microBadge}
                </button>
              );
            })
          )}
        </div>

        {soldList.length > 0 && (
          <div className="flex items-center gap-1 shrink-0" title="Продані Есенції">
            <span className="text-[9px] text-[#7F8A98] mr-0.5">Продано:</span>
            {soldList.map((et) => (
              <div key={et} className="flex items-center gap-0.5">
                <EssenceGemSVG value={et} size={14} />
                <span className="text-[9px] text-[#CBD3DD]">×{player.soldEssences[et]}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
