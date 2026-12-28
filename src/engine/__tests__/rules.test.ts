import { describe, expect, it } from 'vitest';
import { getLegalPlacementsForTile, getMinDustCost, shiftDieValue } from '../legalMoves';
import { getMapById } from '../maps';
import { applyAction, createNewGame } from '../rules';
import type { GameSettings } from '../types';

const baseSettings: GameSettings = {
  phasesCount: 5,
  diceMode: 'classic',
  mapSelectionMode: 'mirror',
  playerNames: ['Аліса', 'Богдан'],
  selectedMapIds: ['orion', 'orion'],
  seed: 42,
};

describe('rules', () => {
  it('shifts die values circularly between 1 and 6', () => {
    expect(shiftDieValue(6, 1)).toBe(1);
    expect(shiftDieValue(1, -1)).toBe(6);
    expect(shiftDieValue(1, -2)).toBe(5);
    expect(shiftDieValue(4, 2)).toBe(6);
  });

  it('computes circular dust cost and applies K08/K12 modifiers', () => {
    const state = createNewGame(baseSettings);
    const p = state.players[0];
    expect(getMinDustCost(p, 6, 1, 'draft')).toBe(1);
    expect(getMinDustCost(p, 1, 5, 'draft')).toBe(2);

    p.knowledgeIds.push('K12');
    expect(getMinDustCost(p, 6, 1, 'draft')).toBe(0);

    p.knowledgeIds.push('K08');
    expect(getMinDustCost(p, 1, 4, 'draft')).toBe(1); // free 1 + 2 via K08 dust
  });

  it('drafts a tile from market and gathers dust', () => {
    let state = createNewGame(baseSettings);
    const p0 = state.players[0];
    const die = p0.dice[0];
    const tile = state.market[die.value].tiles[0];

    state = applyAction(state, {
      type: 'DRAFT_TILE',
      dieId: die.id,
      sector: die.value,
      tileId: tile.id,
      dustDelta: 0,
    });
    expect(state.players[0].reserve[0]?.id).toBe(tile.id);
    expect(state.players[0].dice[0].used).toBe(true);

    const die2 = state.players[0].dice[1];
    const beforeDust = state.players[0].dust;
    state = applyAction(state, { type: 'GATHER_DUST', dieId: die2.id });
    expect(state.players[0].dust).toBe(beforeDust + 2);
  });

  it('enforces Glass Hall no-duplicate-in-region rule and allows override with K01', () => {
    const state = createNewGame(baseSettings);
    const p = state.players[0];
    const map = getMapById('orion');
    // Orion region orion_Hb has 3 contiguous Hall hexes: Hb2(0,1), Hb5(1,1), Hb6(2,1)
    const hbHexes = map.hexes.filter((h) => h.regionId === 'orion_Hb');
    expect(hbHexes.length).toBe(3);

    p.placedTiles[hbHexes[0].id] = { id: 'h_existing', zone: 'hall', hallKind: 'chest' };

    const dupTile = { id: 'h_dup', zone: 'hall' as const, hallKind: 'chest' as const };
    const uniqTile = { id: 'h_uniq', zone: 'hall' as const, hallKind: 'treasury' as const };

    const dupLegal = getLegalPlacementsForTile(state, p, dupTile, null);
    const uniqLegal = getLegalPlacementsForTile(state, p, uniqTile, null);
    expect(dupLegal.some((l) => l.hexId === hbHexes[1].id)).toBe(false);
    expect(uniqLegal.some((l) => l.hexId === hbHexes[1].id)).toBe(true);

    // With K01 duplicate halls in same region ARE legal
    p.knowledgeIds.push('K01');
    const dupWithK01 = getLegalPlacementsForTile(state, p, dupTile, null);
    expect(dupWithK01.some((l) => l.hexId === hbHexes[1].id)).toBe(true);
  });

  it('claims shared Eclipse Die once per round for 1 Star Dust', () => {
    let state = createNewGame(baseSettings);
    state.players[0].dust = 2;
    state = applyAction(state, { type: 'CLAIM_ECLIPSE_DIE' });
    expect(state.players[0].dice.length).toBe(3);
    expect(state.players[0].dust).toBe(1);
    expect(state.eclipseDieClaimedBy).toBe(0);

    // Cannot claim twice
    const afterSecond = applyAction(state, { type: 'CLAIM_ECLIPSE_DIE' });
    expect(afterSecond.players[0].dice.length).toBe(3);
  });

  it('supports buying from Eclipse Market once per turn for 2 coins', () => {
    let state = createNewGame(baseSettings);
    state.players[0].coins = 4;
    const ecTile = state.eclipseMarket[0];
    state = applyAction(state, { type: 'BUY_ECLIPSE_TILE', tileId: ecTile.id });
    expect(state.players[0].coins).toBe(2);
    expect(state.players[0].reserve[0]?.id).toBe(ecTile.id);

    // Second buy same turn rejected
    const secondTile = state.eclipseMarket[0];
    const rejected = applyAction(state, { type: 'BUY_ECLIPSE_TILE', tileId: secondTile.id });
    expect(rejected.players[0].coins).toBe(2);
  });
});
