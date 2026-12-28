import { describe, expect, it } from 'vitest';
import { ZONE_LIST } from '../catalog';
import { generateRadius3Coords, getNeighbors, hexKey } from '../hexMath';
import { BOARD_MAPS } from '../maps';
import type { DieValue, ZoneType } from '../types';

describe('BOARD_MAPS', () => {
  const validKeys = new Set(generateRadius3Coords().map((c) => hexKey(c.q, c.r)));

  it('provides exactly 8 unique maps', () => {
    expect(BOARD_MAPS.length).toBe(8);
    expect(new Set(BOARD_MAPS.map((m) => m.id)).size).toBe(8);
  });

  for (const map of BOARD_MAPS) {
    it(`validates map "${map.id}" (${map.name})`, () => {
      expect(map.hexes.length).toBe(37);

      const seen = new Set<string>();
      const startHexes = map.hexes.filter((h) => h.isStart);
      expect(startHexes.length).toBe(1);
      expect(startHexes[0].zone).toBe('observatory');

      const zoneCounts: Record<ZoneType, number> = {
        observatory: 0,
        greenhouse: 0,
        pool: 0,
        hall: 0,
        workshop: 0,
        knowledge: 0,
      };
      const dieCounts: Record<DieValue, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };

      for (const h of map.hexes) {
        expect(validKeys.has(h.id)).toBe(true);
        expect(seen.has(h.id)).toBe(false);
        seen.add(h.id);
        zoneCounts[h.zone]++;
        dieCounts[h.dieValue]++;
      }

      // Every zone must appear at least 3 times
      for (const z of ZONE_LIST) {
        expect(zoneCounts[z]).toBeGreaterThanOrEqual(3);
      }
      // Every die value 1..6 must appear at least 4 times
      for (const d of [1, 2, 3, 4, 5, 6] as DieValue[]) {
        expect(dieCounts[d]).toBeGreaterThanOrEqual(4);
      }

      // Verify every region is contiguous & size 1..6
      const byRegion = new Map<string, typeof map.hexes>();
      for (const h of map.hexes) {
        if (!byRegion.has(h.regionId)) byRegion.set(h.regionId, []);
        byRegion.get(h.regionId)!.push(h);
      }
      for (const [, hexes] of byRegion) {
        expect(hexes.length).toBeGreaterThanOrEqual(1);
        expect(hexes.length).toBeLessThanOrEqual(6);
        const zone = hexes[0].zone;
        expect(hexes.every((x) => x.zone === zone)).toBe(true);

        const set = new Set(hexes.map((x) => x.id));
        const visited = new Set<string>([hexes[0].id]);
        const queue = [hexes[0]];
        while (queue.length > 0) {
          const curr = queue.shift()!;
          for (const nb of getNeighbors(curr.q, curr.r)) {
            const nid = hexKey(nb.q, nb.r);
            if (set.has(nid) && !visited.has(nid)) {
              visited.add(nid);
              queue.push(hexes.find((x) => x.id === nid)!);
            }
          }
        }
        expect(visited.size).toBe(hexes.length);
      }
    });
  }
});
