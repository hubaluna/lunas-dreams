import type { HexCoord, MapHexTemplate, Tile, ZoneType } from './types';

export const HEX_RADIUS = 3;

/**
 * Pointy-top axial directions in exact correspondence with edge index i -> edge connects vertex i to (i+1)%6.
 * Vertices for pointy-top hex: angle_deg = 60 * i - 30 -> [-30, 30, 90, 150, 210, 270]
 * Edge mid-angles: [0, 60, 120, 180, 240, 300] degrees (y increases downward in SVG):
 *   0 (0°,   E):  (+1,  0)
 *   1 (60°,  SE): ( 0, +1)
 *   2 (120°, SW): (-1, +1)
 *   3 (180°, W):  (-1,  0)
 *   4 (240°, NW): ( 0, -1)
 *   5 (300°, NE): (+1, -1)
 */
export const HEX_DIRECTIONS: readonly HexCoord[] = [
  { q: 1, r: 0 },
  { q: 0, r: 1 },
  { q: -1, r: 1 },
  { q: -1, r: 0 },
  { q: 0, r: -1 },
  { q: 1, r: -1 },
] as const;

export function hexKey(q: number, r: number): string {
  return `${q},${r}`;
}

export function parseHexKey(id: string): HexCoord {
  const [q, r] = id.split(',').map(Number);
  return { q, r };
}

export function generateRadius3Coords(): HexCoord[] {
  const coords: HexCoord[] = [];
  for (let r = -HEX_RADIUS; r <= HEX_RADIUS; r++) {
    const qMin = Math.max(-HEX_RADIUS, -r - HEX_RADIUS);
    const qMax = Math.min(HEX_RADIUS, -r + HEX_RADIUS);
    for (let q = qMin; q <= qMax; q++) {
      coords.push({ q, r });
    }
  }
  return coords;
}

export function getNeighbors(q: number, r: number): HexCoord[] {
  return HEX_DIRECTIONS.map((d) => ({ q: q + d.q, r: r + d.r }));
}

export function isAdjacent(a: HexCoord, b: HexCoord): boolean {
  const dq = a.q - b.q;
  const dr = a.r - b.r;
  const ds = -a.q - a.r - (-b.q - b.r);
  return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(ds)) === 1;
}

export function axialToPixel(q: number, r: number, size: number): { x: number; y: number } {
  const x = size * Math.sqrt(3) * (q + r / 2);
  const y = size * (3 / 2) * r;
  return { x, y };
}

export function getPointyHexVertices(
  cx: number,
  cy: number,
  size: number,
): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 6; i++) {
    const angleRad = ((60 * i - 30) * Math.PI) / 180;
    pts.push({
      x: cx + size * Math.cos(angleRad),
      y: cy + size * Math.sin(angleRad),
    });
  }
  return pts;
}

export interface EdgeSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  regionId: string;
  zone: ZoneType;
}

/**
 * Computes exact outer boundary edges for every region cluster so SVG can draw crisp
 * continuous double-gold borders matching the luxury Art Deco mockup.
 */
export function computeRegionOuterEdges(
  hexes: MapHexTemplate[],
  size: number,
): EdgeSegment[] {
  const byCoord = new Map<string, MapHexTemplate>();
  for (const h of hexes) {
    byCoord.set(hexKey(h.q, h.r), h);
  }

  const segments: EdgeSegment[] = [];
  for (const h of hexes) {
    const center = axialToPixel(h.q, h.r, size);
    const verts = getPointyHexVertices(center.x, center.y, size);
    for (let dirIdx = 0; dirIdx < 6; dirIdx++) {
      const dir = HEX_DIRECTIONS[dirIdx];
      const neighbor = byCoord.get(hexKey(h.q + dir.q, h.r + dir.r));
      if (!neighbor || neighbor.regionId !== h.regionId) {
        const v1 = verts[dirIdx];
        const v2 = verts[(dirIdx + 1) % 6];
        segments.push({
          x1: v1.x,
          y1: v1.y,
          x2: v2.x,
          y2: v2.y,
          regionId: h.regionId,
          zone: h.zone,
        });
      }
    }
  }
  return segments;
}

/**
 * Computes SVG segments connecting adjacent built hexes inside closed regions (constellation glow).
 */
export function computeClosedRegionLinks(
  hexes: MapHexTemplate[],
  closedRegions: string[],
  size: number,
): Array<{ x1: number; y1: number; x2: number; y2: number; zone: ZoneType; regionId: string }> {
  const closedSet = new Set(closedRegions);
  const byCoord = new Map<string, MapHexTemplate>();
  for (const h of hexes) {
    byCoord.set(hexKey(h.q, h.r), h);
  }
  const links: Array<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    zone: ZoneType;
    regionId: string;
  }> = [];

  for (const h of hexes) {
    if (!closedSet.has(h.regionId)) continue;
    const c1 = axialToPixel(h.q, h.r, size);
    // Only check first 3 directions to avoid duplicates
    for (let dirIdx = 0; dirIdx < 3; dirIdx++) {
      const dir = HEX_DIRECTIONS[dirIdx];
      const nb = byCoord.get(hexKey(h.q + dir.q, h.r + dir.r));
      if (nb && nb.regionId === h.regionId) {
        const c2 = axialToPixel(nb.q, nb.r, size);
        links.push({
          x1: c1.x,
          y1: c1.y,
          x2: c2.x,
          y2: c2.y,
          zone: h.zone,
          regionId: h.regionId,
        });
      }
    }
  }
  return links;
}

/**
 * Finds connected components of built hexes that contain >= 2 Observatories.
 * Returns count of connected Observatories (+3 VP each at endgame) and constellation edges.
 */
export function getConnectedObservatories(
  hexes: MapHexTemplate[],
  placedTiles: Record<string, Tile>,
): { count: number; edges: Array<{ from: string; to: string }> } {
  const byId = new Map<string, MapHexTemplate>();
  for (const h of hexes) byId.set(h.id, h);

  const visited = new Set<string>();
  let count = 0;
  const edges: Array<{ from: string; to: string }> = [];

  for (const h of hexes) {
    if (!placedTiles[h.id] || visited.has(h.id)) continue;

    // BFS this connected component of built tiles
    const queue = [h.id];
    const comp: string[] = [];
    visited.add(h.id);

    while (queue.length > 0) {
      const currId = queue.shift()!;
      comp.push(currId);
      const curr = byId.get(currId)!;
      for (const nb of getNeighbors(curr.q, curr.r)) {
        const nbId = hexKey(nb.q, nb.r);
        if (placedTiles[nbId] && !visited.has(nbId)) {
          visited.add(nbId);
          queue.push(nbId);
        }
      }
    }

    const obs = comp.filter((id) => placedTiles[id]?.zone === 'observatory');
    if (obs.length >= 2) {
      count += obs.length;
      // Draw minimal spanning chain inside component connecting observatories cleanly
      for (let i = 0; i < obs.length - 1; i++) {
        edges.push({ from: obs[i], to: obs[i + 1] });
      }
    }
  }

  return { count, edges };
}

export function getLongestBuiltChain(
  hexes: MapHexTemplate[],
  placedTiles: Record<string, Tile>,
): number {
  const byId = new Map<string, MapHexTemplate>();
  for (const h of hexes) byId.set(h.id, h);

  const visited = new Set<string>();
  let best = 0;

  for (const h of hexes) {
    if (!placedTiles[h.id] || visited.has(h.id)) continue;
    const queue = [h.id];
    visited.add(h.id);
    let size = 0;

    while (queue.length > 0) {
      const currId = queue.shift()!;
      size++;
      const curr = byId.get(currId)!;
      for (const nb of getNeighbors(curr.q, curr.r)) {
        const nbId = hexKey(nb.q, nb.r);
        if (placedTiles[nbId] && !visited.has(nbId)) {
          visited.add(nbId);
          queue.push(nbId);
        }
      }
    }
    if (size > best) best = size;
  }

  return best;
}

export function getRegionHexes(hexes: MapHexTemplate[], regionId: string): MapHexTemplate[] {
  return hexes.filter((h) => h.regionId === regionId);
}

export function getRegionMap(hexes: MapHexTemplate[]): Record<string, MapHexTemplate[]> {
  const map: Record<string, MapHexTemplate[]> = {};
  for (const h of hexes) {
    if (!map[h.regionId]) map[h.regionId] = [];
    map[h.regionId].push(h);
  }
  return map;
}
