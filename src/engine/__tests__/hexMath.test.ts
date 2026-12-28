import { describe, expect, it } from 'vitest';
import {
  axialToPixel,
  computeRegionOuterEdges,
  generateRadius3Coords,
  getConnectedObservatories,
  getLongestBuiltChain,
  getNeighbors,
  getPointyHexVertices,
  HEX_DIRECTIONS,
  hexKey,
  isAdjacent,
} from '../hexMath';
import { BOARD_MAPS } from '../maps';
import type { Tile } from '../types';

describe('hexMath', () => {
  it('generates exact 37 unique radius-3 hex coordinates', () => {
    const coords = generateRadius3Coords();
    expect(coords.length).toBe(37);
    const keys = new Set(coords.map((c) => hexKey(c.q, c.r)));
    expect(keys.size).toBe(37);
    for (const c of coords) {
      expect(Math.max(Math.abs(c.q), Math.abs(c.r), Math.abs(c.q + c.r))).toBeLessThanOrEqual(3);
    }
  });

  it('maintains symmetric adjacency for all neighbors', () => {
    const nbs = getNeighbors(0, 0);
    expect(nbs.length).toBe(6);
    for (const n of nbs) {
      expect(isAdjacent({ q: 0, r: 0 }, n)).toBe(true);
      expect(isAdjacent(n, { q: 0, r: 0 })).toBe(true);
    }
  });

  it('aligns pointy-top edge index i outward normal with HEX_DIRECTIONS[i]', () => {
    const size = 50;
    const c0 = axialToPixel(0, 0, size);
    const verts = getPointyHexVertices(c0.x, c0.y, size);

    for (let i = 0; i < 6; i++) {
      const v1 = verts[i];
      const v2 = verts[(i + 1) % 6];
      const midX = (v1.x + v2.x) / 2;
      const midY = (v1.y + v2.y) / 2;

      const dir = HEX_DIRECTIONS[i];
      const cn = axialToPixel(dir.q, dir.r, size);
      // Midpoint of shared edge MUST equal halfway between center 0 and neighbor center!
      expect(midX).toBeCloseTo((c0.x + cn.x) / 2, 5);
      expect(midY).toBeCloseTo((c0.y + cn.y) / 2, 5);
    }
  });

  it('computes region outer edges with no zero-length segments', () => {
    const orion = BOARD_MAPS[0];
    const edges = computeRegionOuterEdges(orion.hexes, 40);
    expect(edges.length).toBeGreaterThan(30);
    for (const e of edges) {
      const len = Math.hypot(e.x2 - e.x1, e.y2 - e.y1);
      expect(len).toBeCloseTo(40, 4);
    }
  });

  it('detects connected observatories via built hex chain', () => {
    const orion = BOARD_MAPS[0];
    const placed: Record<string, Tile> = {
      '0,0': { id: 'o1', zone: 'observatory' },
      '1,0': { id: 'g1', zone: 'greenhouse' },
      '2,0': { id: 'g2', zone: 'greenhouse' },
      '3,0': { id: 'o2', zone: 'observatory' },
      '-3,0': { id: 'o3', zone: 'observatory' }, // isolated
    };
    const res = getConnectedObservatories(orion.hexes, placed);
    expect(res.count).toBe(2);
    expect(res.edges.length).toBe(1);
    expect(getLongestBuiltChain(orion.hexes, placed)).toBe(4);
  });
});
