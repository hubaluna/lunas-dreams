import { describe, expect, it } from 'vitest';
import {
  getLegalDraftSectors,
  getLegalPlacementsWithCurrentDust,
  getLegalSellEssences,
} from '../legalMoves';
import { BOARD_MAPS } from '../maps';
import { applyAction, createNewGame } from '../rules';
import type { DiceMode, DieValue, GameState } from '../types';

function playAutomatedGame(mapId: string, diceMode: DiceMode, phasesCount: 3 | 5, seed: number): GameState {
  let state = createNewGame({
    phasesCount,
    diceMode,
    mapSelectionMode: 'mirror',
    playerNames: ['Bot A', 'Bot B'],
    selectedMapIds: [mapId, mapId],
    seed,
  });

  let guard = 0;
  while (state.status === 'playing' && guard < 1500) {
    guard++;
    const activePid = state.turnOrder[state.activePlayerIndex];
    const p = state.players[activePid];

    // Resolve pending bonuses first
    if (state.pendingBonuses.length > 0) {
      const b = state.pendingBonuses[0];
      if (b.kind === 'PICK_POOL_SECTOR') {
        const s = ([1, 2, 3, 4, 5, 6] as DieValue[]).find(
          (k) => state.market[k].essences.length > 0,
        );
        state = s
          ? applyAction(state, { type: 'PICK_POOL_SECTORS', bonusId: b.id, sectors: [s] })
          : applyAction(state, { type: 'SKIP_PENDING_BONUS', bonusId: b.id });
        continue;
      }
      if (b.kind === 'LUNA_FREE_DRAFT') {
        const s = ([1, 2, 3, 4, 5, 6] as DieValue[]).find((k) => state.market[k].tiles.length > 0);
        state = s
          ? applyAction(state, {
              type: 'LUNA_FREE_DRAFT',
              bonusId: b.id,
              sector: s,
              tileId: state.market[s].tiles[0].id,
              replaceSlot: 0,
            })
          : applyAction(state, { type: 'SKIP_PENDING_BONUS', bonusId: b.id });
        continue;
      }
      if (b.kind === 'FREE_SELL_ESSENCE') {
        const sells = getLegalSellEssences(p, null, true);
        state =
          sells.length > 0
            ? applyAction(state, {
                type: 'SELL_ESSENCES',
                dieId: '',
                essenceType: sells[0].essenceType,
                dustDelta: 0,
                useFreeBonusId: b.id,
              })
            : applyAction(state, { type: 'SKIP_PENDING_BONUS', bonusId: b.id });
        continue;
      }
      if (b.kind === 'FREE_PLACE_FROM_RESERVE' || b.kind === 'FREE_ANY_ACTION') {
        let acted = false;
        for (let slot = 0; slot < 3; slot++) {
          const tile = p.reserve[slot];
          if (!tile) continue;
          const placements = getLegalPlacementsWithCurrentDust(
            state,
            p,
            tile,
            null,
            true,
            b.allowedZones,
          );
          if (placements.length > 0) {
            state = applyAction(state, {
              type: 'PLACE_TILE',
              dieId: '',
              reserveSlot: slot,
              hexId: placements[0].hexId,
              dustDelta: 0,
              useFreeBonusId: b.id,
            });
            acted = true;
            break;
          }
        }
        if (!acted) {
          state = applyAction(state, { type: 'SKIP_PENDING_BONUS', bonusId: b.id });
        }
        continue;
      }
    }

    // Buy eclipse tile when affordable and reserve has space
    if (!p.boughtEclipseThisTurn && p.coins >= 2 && state.eclipseMarket.length > 0 && p.reserve.includes(null)) {
      state = applyAction(state, {
        type: 'BUY_ECLIPSE_TILE',
        tileId: state.eclipseMarket[0].id,
      });
      continue;
    }

    // Find next unused die
    const dieList = diceMode === 'astrolabe' ? state.astrolabeDice : p.dice;
    const usedInAstrolabeTurn =
      diceMode === 'astrolabe' &&
      state.turnActionsLog.some(
        (e) => e.text.startsWith('Взяв') || e.text.startsWith('Побудував') || e.text.startsWith('Продав') || e.text.startsWith('Зібрав'),
      );
    const die = usedInAstrolabeTurn ? undefined : dieList.find((d) => !d.used);

    if (!die) {
      state = applyAction(state, { type: 'END_TURN' });
      continue;
    }

    // Priority 1: Place from reserve
    let didAction = false;
    for (let slot = 0; slot < 3; slot++) {
      const tile = p.reserve[slot];
      if (!tile) continue;
      const placements = getLegalPlacementsWithCurrentDust(state, p, tile, die.value, false);
      if (placements.length > 0) {
        const pick = placements[0];
        const delta = ((pick.neededValue - die.value + 9) % 6) - 3;
        const next = applyAction(state, {
          type: 'PLACE_TILE',
          dieId: die.id,
          reserveSlot: slot,
          hexId: pick.hexId,
          dustDelta: delta,
        });
        if (next !== state) {
          state = next;
          didAction = true;
          break;
        }
      }
    }
    if (didAction) continue;

    // Priority 2: Draft from market
    const drafts = getLegalDraftSectors(state, p, die.value, false);
    if (drafts.length > 0 && (p.reserve.includes(null) || guard % 3 === 0)) {
      const d = drafts[0];
      const delta = ((d.sector - die.value + 9) % 6) - 3;
      const tile = state.market[d.sector].tiles[0];
      const next = applyAction(state, {
        type: 'DRAFT_TILE',
        dieId: die.id,
        sector: d.sector,
        tileId: tile.id,
        dustDelta: delta,
        replaceSlot: 0,
      });
      if (next !== state) {
        state = next;
        continue;
      }
    }

    // Priority 3: Sell essences
    const sells = getLegalSellEssences(p, die.value, false);
    if (sells.length > 0) {
      const s = sells[0];
      const delta = ((s.essenceType - die.value + 9) % 6) - 3;
      const next = applyAction(state, {
        type: 'SELL_ESSENCES',
        dieId: die.id,
        essenceType: s.essenceType,
        dustDelta: delta,
      });
      if (next !== state) {
        state = next;
        continue;
      }
    }

    // Fallback: Gather dust
    state = applyAction(state, { type: 'GATHER_DUST', dieId: die.id });
  }

  return state;
}

describe('full game simulations', () => {
  for (const map of BOARD_MAPS) {
    it(`completes a full 5-phase CLASSIC game on "${map.id}" with valid scores`, () => {
      const finalState = playAutomatedGame(map.id, 'classic', 5, 100 + map.id.length * 17);
      expect(finalState.status).toBe('finished');
      expect(finalState.scoreBreakdown).toBeDefined();
      const [b0, b1] = finalState.scoreBreakdown!;
      expect(Number.isFinite(b0.total)).toBe(true);
      expect(Number.isFinite(b1.total)).toBe(true);
      expect(b0.total).toBeGreaterThan(0);
      expect(b1.total).toBeGreaterThan(0);
    });
  }

  it('completes a full 3-phase ASTROLABE game cleanly', () => {
    const finalState = playAutomatedGame('twin-moon', 'astrolabe', 3, 777);
    expect(finalState.status).toBe('finished');
    expect(finalState.scoreBreakdown).toBeDefined();
    expect(finalState.scoreBreakdown![0].total).toBeGreaterThan(0);
  });
});
