import { describe, expect, it } from 'vitest';
import { getMapById } from '../maps';
import { createNewGame } from '../rules';
import {
  calculateGreenhousePoints,
  computeEndgameKnowledgePoints,
  computePlayerScoreBreakdown,
  getRegionClosePoints,
} from '../scoring';

describe('scoring', () => {
  it('follows triangular region size points table', () => {
    expect(getRegionClosePoints(1)).toBe(1);
    expect(getRegionClosePoints(2)).toBe(3);
    expect(getRegionClosePoints(3)).toBe(6);
    expect(getRegionClosePoints(4)).toBe(10);
    expect(getRegionClosePoints(5)).toBe(15);
    expect(getRegionClosePoints(6)).toBe(21);
  });

  it('sums matching flora specimens inside the same greenhouse region (+K07 bonus)', () => {
    const state = createNewGame({
      phasesCount: 5,
      diceMode: 'classic',
      mapSelectionMode: 'mirror',
      playerNames: ['A', 'B'],
      selectedMapIds: ['orion', 'orion'],
      seed: 10,
    });
    const p = state.players[0];
    const map = getMapById('orion');
    const garden = map.hexes.filter((h) => h.regionId === 'orion_Ga');

    p.placedTiles[garden[0].id] = {
      id: 'g1',
      zone: 'greenhouse',
      floraKind: 'owl',
      floraCount: 3,
    };
    const nextOwl = { id: 'g2', zone: 'greenhouse' as const, floraKind: 'owl' as const, floraCount: 2 as const };
    const nextStag = { id: 'g3', zone: 'greenhouse' as const, floraKind: 'stag' as const, floraCount: 4 as const };

    expect(calculateGreenhousePoints(p, garden, nextOwl)).toBe(5);
    expect(calculateGreenhousePoints(p, garden, nextStag)).toBe(4);

    // K07 adds +1 to every greenhouse tile
    p.knowledgeIds.push('K07');
    expect(calculateGreenhousePoints(p, garden, nextOwl)).toBe(7); // (3+1) + (2+1)
  });

  it('scores endgame knowledge tiles accurately', () => {
    const state = createNewGame({
      phasesCount: 5,
      diceMode: 'classic',
      mapSelectionMode: 'mirror',
      playerNames: ['A', 'B'],
      selectedMapIds: ['orion', 'orion'],
      seed: 15,
    });
    const p = state.players[0];
    p.soldEssences = { 1: 2, 2: 0, 3: 1, 4: 0, 5: 3, 6: 0 };
    p.closedRegions = ['r1', 'r2', 'r3'];
    p.placedTiles['1,0'] = { id: 'h1', zone: 'hall', hallKind: 'lighthouse' };
    p.placedTiles['2,0'] = { id: 'h2', zone: 'hall', hallKind: 'lighthouse' };
    p.knowledgeIds = ['K15', 'K23', 'K26'];

    // K15: 3 unique sold * 3 = 9; K23: 2 lighthouses * 4 = 8; K26: 3 closed regions * 2 = 6 -> 23
    expect(computeEndgameKnowledgePoints(p)).toBe(23);

    p.coins = 3;
    p.dust = 5; // floor(5/2) = 2
    p.essences = { 1: 1, 2: 1, 3: 0, 4: 0, 5: 0, 6: 0 }; // 2 unsold
    const bd = computePlayerScoreBreakdown(p);
    expect(bd.leftovers).toBe(7);
    expect(bd.endgameKnowledge).toBe(23);
  });
});
