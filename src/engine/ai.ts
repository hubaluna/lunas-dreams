import { getAdjacentEmptyHexIds, getLegalDraftSectors, getLegalPlacementsWithCurrentDust, getLegalSellEssences } from './legalMoves';
import { getRegionHexes } from './hexMath';
import { getMapById } from './maps';
import { hasKnowledge } from './scoring';
import type { AiDifficulty, DieValue, GameAction, GameState, PlayerState, Tile } from './types';

function dustDeltaFor(from: DieValue, to: DieValue): number {
  return ((to - from + 9) % 6) - 3;
}

function zonePriorityScore(
  state: GameState,
  player: PlayerState,
  tile: Tile,
): number {
  const mapDef = getMapById(player.mapId);
  const adjacent = getAdjacentEmptyHexIds(player.mapId, player.placedTiles);
  let best = 0;

  for (const hex of mapDef.hexes) {
    if (!adjacent.has(hex.id) || hex.zone !== tile.zone) continue;
    const region = getRegionHexes(mapDef.hexes, hex.regionId);
    const remaining = region.filter((h) => !player.placedTiles[h.id]).length;
    let s = 10 + (remaining === 1 ? 14 : remaining === 2 ? 7 : 3);
    if (state.lunaFocusZone === hex.zone && remaining <= 2) s += 4;
    if (tile.zone === 'observatory') s += 6;
    if (tile.zone === 'workshop' && state.phase <= 3) s += 5;
    if (tile.zone === 'knowledge' && tile.knowledgeId) {
      const kd = tile.knowledgeId;
      if (state.phase <= 2 && ['K02', 'K07', 'K08', 'K09', 'K10', 'K11', 'K12', 'K14'].includes(kd)) {
        s += 6;
      }
      if (state.phase >= 3 && ['K15', 'K24', 'K25', 'K26'].includes(kd)) {
        s += 5;
      }
    }
    if (tile.zone === 'hall' && tile.hallKind === 'lighthouse') s += 5;
    if (tile.zone === 'hall' && tile.hallKind === 'lunaTower') s += 4;
    if (tile.zone === 'greenhouse' && tile.floraCount) s += tile.floraCount;
    if (s > best) best = s;
  }

  return best > 0 ? best : 2;
}

function scorePlacement(
  state: GameState,
  player: PlayerState,
  tile: Tile,
  previewPoints: number,
  willCloseRegion: boolean,
  willCompleteColor: boolean,
  dustCost: number,
  difficulty: AiDifficulty,
): number {
  let score = previewPoints * 2.4 - dustCost * 1.6;
  if (willCloseRegion) score += 8 + (state.settings.phasesCount - state.phase) * 1.8;
  if (willCompleteColor) score += 9;
  if (tile.zone === 'observatory') score += 11;
  if (tile.zone === 'workshop') score += (state.settings.phasesCount - state.phase + 1) * 2.6;
  if (tile.zone === 'pool') score += 5 + (state.turnOrder[0] !== player.id ? 4 : 0);
  if (tile.zone === 'hall') {
    score += tile.hallKind === 'lighthouse' ? 7 : tile.hallKind === 'chest' ? 5 : tile.hallKind === 'treasury' ? 4 : 6;
  }
  if (tile.zone === 'knowledge') score += state.phase <= 3 ? 7 : 5;
  if (difficulty === 'apprentice') {
    // Slightly gentler evaluation for Apprentice
    score *= 0.78 + ((state.rngState % 45) / 100);
  } else if (difficulty === 'grandmaster') {
    if (state.lunaFocusZone === tile.zone && willCloseRegion) score += 5;
  }
  return score;
}

export function chooseNextAiAction(
  state: GameState,
  difficulty: Exclude<AiDifficulty, 'none'>,
  astrolabeUsedThisTurn: boolean,
): GameAction {
  const activePid = state.turnOrder[state.activePlayerIndex];
  const p = state.players[activePid];

  // 1. Always resolve pending bonuses first
  if (state.pendingBonuses.length > 0) {
    const b = state.pendingBonuses[0];
    if (b.kind === 'PICK_POOL_SECTOR') {
      const sectors = ([1, 2, 3, 4, 5, 6] as DieValue[]).filter(
        (s) => state.market[s].essences.length > 0,
      );
      if (sectors.length === 0) return { type: 'SKIP_PENDING_BONUS', bonusId: b.id };
      if (b.maxAdjacent === 2) {
        let bestPair: DieValue[] = [sectors[0]];
        let bestCount = state.market[sectors[0]].essences.length;
        for (const s of [1, 2, 3, 4, 5, 6] as DieValue[]) {
          const nextS = ((s % 6) + 1) as DieValue;
          const cnt = state.market[s].essences.length + state.market[nextS].essences.length;
          if (cnt > bestCount) {
            bestCount = cnt;
            bestPair = [s, nextS].filter((x) => state.market[x].essences.length > 0);
          }
        }
        return { type: 'PICK_POOL_SECTORS', bonusId: b.id, sectors: bestPair };
      }
      sectors.sort((a, c) => state.market[c].essences.length - state.market[a].essences.length);
      return { type: 'PICK_POOL_SECTORS', bonusId: b.id, sectors: [sectors[0]] };
    }

    if (b.kind === 'LUNA_FREE_DRAFT') {
      let best: { sector: DieValue; tileId: string; score: number } | null = null;
      for (const s of [1, 2, 3, 4, 5, 6] as DieValue[]) {
        for (const t of state.market[s].tiles) {
          const sc = zonePriorityScore(state, p, t);
          if (!best || sc > best.score) best = { sector: s, tileId: t.id, score: sc };
        }
      }
      if (!best) return { type: 'SKIP_PENDING_BONUS', bonusId: b.id };
      return {
        type: 'LUNA_FREE_DRAFT',
        bonusId: b.id,
        sector: best.sector,
        tileId: best.tileId,
        replaceSlot: 0,
      };
    }

    if (b.kind === 'FREE_SELL_ESSENCE') {
      const sells = getLegalSellEssences(p, null, true).sort((a, c) => c.count - a.count);
      if (sells.length === 0) return { type: 'SKIP_PENDING_BONUS', bonusId: b.id };
      return {
        type: 'SELL_ESSENCES',
        dieId: '',
        essenceType: sells[0].essenceType,
        dustDelta: 0,
        useFreeBonusId: b.id,
      };
    }

    if (b.kind === 'FREE_PLACE_FROM_RESERVE' || b.kind === 'FREE_ANY_ACTION') {
      let bestPlace: { slot: number; hexId: string; score: number } | null = null;
      for (let slot = 0; slot < 3; slot++) {
        const tile = p.reserve[slot];
        if (!tile) continue;
        const placements = getLegalPlacementsWithCurrentDust(state, p, tile, null, true, b.allowedZones);
        for (const lp of placements) {
          const sc = scorePlacement(
            state,
            p,
            tile,
            lp.preview.totalPoints,
            lp.preview.willCloseRegion,
            lp.preview.willCompleteColor,
            0,
            difficulty,
          );
          if (!bestPlace || sc > bestPlace.score) bestPlace = { slot, hexId: lp.hexId, score: sc };
        }
      }
      if (bestPlace) {
        return {
          type: 'PLACE_TILE',
          dieId: '',
          reserveSlot: bestPlace.slot,
          hexId: bestPlace.hexId,
          dustDelta: 0,
          useFreeBonusId: b.id,
        };
      }
      if (b.kind === 'FREE_ANY_ACTION') {
        const sells = getLegalSellEssences(p, null, true).sort((a, c) => c.count - a.count);
        if (sells.length > 0 && sells[0].count >= 2) {
          return {
            type: 'SELL_ESSENCES',
            dieId: '',
            essenceType: sells[0].essenceType,
            dustDelta: 0,
            useFreeBonusId: b.id,
          };
        }
        let bestDraft: { sector: DieValue; tileId: string; score: number } | null = null;
        for (const s of [1, 2, 3, 4, 5, 6] as DieValue[]) {
          for (const t of state.market[s].tiles) {
            const sc = zonePriorityScore(state, p, t);
            if (!bestDraft || sc > bestDraft.score) bestDraft = { sector: s, tileId: t.id, score: sc };
          }
        }
        if (bestDraft && p.reserve.includes(null)) {
          return {
            type: 'DRAFT_TILE',
            dieId: '',
            sector: bestDraft.sector,
            tileId: bestDraft.tileId,
            dustDelta: 0,
            useFreeBonusId: b.id,
          };
        }
        return { type: 'GATHER_DUST', dieId: '', useFreeBonusId: b.id };
      }
      return { type: 'SKIP_PENDING_BONUS', bonusId: b.id };
    }
  }

  // 2. Claim Eclipse Die on grandmaster/astronomer if dust is plentiful
  if (
    state.settings.diceMode === 'classic' &&
    difficulty !== 'apprentice' &&
    state.eclipseDieClaimedBy === null &&
    p.dust >= (difficulty === 'grandmaster' ? 2 : 3)
  ) {
    return { type: 'CLAIM_ECLIPSE_DIE' };
  }

  // 3. Consider Eclipse Market buy for 2 coins when reserve has space
  if (
    !p.boughtEclipseThisTurn &&
    p.coins >= 2 &&
    p.reserve.includes(null) &&
    (state.eclipseMarket.length > 0 || hasKnowledge(p, 'K06'))
  ) {
    let bestBuy: { tileId: string; fromSector?: DieValue; score: number } | null = null;
    for (const t of state.eclipseMarket) {
      const sc = zonePriorityScore(state, p, t);
      if (!bestBuy || sc > bestBuy.score) bestBuy = { tileId: t.id, score: sc };
    }
    if (hasKnowledge(p, 'K06')) {
      for (const s of [1, 2, 3, 4, 5, 6] as DieValue[]) {
        for (const t of state.market[s].tiles) {
          const sc = zonePriorityScore(state, p, t);
          if (!bestBuy || sc > bestBuy.score) bestBuy = { tileId: t.id, fromSector: s, score: sc };
        }
      }
    }
    if (bestBuy && (difficulty === 'grandmaster' ? bestBuy.score >= 12 : bestBuy.score >= 15)) {
      return {
        type: 'BUY_ECLIPSE_TILE',
        tileId: bestBuy.tileId,
        fromSector: bestBuy.fromSector,
      };
    }
  }

  // 4. Pick best unused die action
  const isAstrolabe = state.settings.diceMode === 'astrolabe';
  const dieList = isAstrolabe ? state.astrolabeDice : p.dice;
  const availableDice = astrolabeUsedThisTurn ? [] : dieList.filter((d) => !d.used);

  if (availableDice.length === 0) {
    return { type: 'END_TURN' };
  }

  type ScoredAction = { action: GameAction; score: number };
  const candidates: ScoredAction[] = [];

  for (const die of availableDice) {
    // Placements
    for (let slot = 0; slot < 3; slot++) {
      const tile = p.reserve[slot];
      if (!tile) continue;
      const placements = getLegalPlacementsWithCurrentDust(state, p, tile, die.value, false);
      for (const lp of placements) {
        candidates.push({
          action: {
            type: 'PLACE_TILE',
            dieId: die.id,
            reserveSlot: slot,
            hexId: lp.hexId,
            dustDelta: dustDeltaFor(die.value, lp.neededValue),
          },
          score: scorePlacement(
            state,
            p,
            tile,
            lp.preview.totalPoints,
            lp.preview.willCloseRegion,
            lp.preview.willCompleteColor,
            lp.dustCost,
            difficulty,
          ),
        });
      }
    }

    // Drafts (prefer when reserve has empty space)
    if (p.reserve.includes(null) || difficulty === 'apprentice') {
      const drafts = getLegalDraftSectors(state, p, die.value, false);
      const emptyBonus = p.reserve.includes(null) ? 4 : -14;
      for (const d of drafts) {
        for (const t of state.market[d.sector].tiles) {
          const sc = zonePriorityScore(state, p, t) + emptyBonus - d.dustCost * 2.2;
          candidates.push({
            action: {
              type: 'DRAFT_TILE',
              dieId: die.id,
              sector: d.sector,
              tileId: t.id,
              dustDelta: dustDeltaFor(die.value, d.sector),
              replaceSlot: 0,
            },
            score: sc,
          });
        }
      }
    }

    // Essence sales
    const sells = getLegalSellEssences(p, die.value, false);
    for (const s of sells) {
      const sc = s.count * 5.2 + (p.coins < 2 ? 4.5 : 1.5) - s.dustCost * 2.0;
      candidates.push({
        action: {
          type: 'SELL_ESSENCES',
          dieId: die.id,
          essenceType: s.essenceType,
          dustDelta: dustDeltaFor(die.value, s.essenceType),
        },
        score: sc,
      });
    }

    // Gather dust
    const dustGain = hasKnowledge(p, 'K14') ? 4 : 2;
    const dustScore = (p.dust <= 1 ? 8 : p.dust <= 3 ? 4.5 : 1.5) + dustGain * 0.8 + (hasKnowledge(p, 'K13') ? 3 : 0);
    candidates.push({
      action: { type: 'GATHER_DUST', dieId: die.id },
      score: dustScore,
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  if (difficulty === 'apprentice' && candidates.length >= 2) {
    const pickIdx = (state.rngState + state.round) % Math.min(3, candidates.length);
    return candidates[pickIdx].action;
  }
  return candidates[0].action;
}
