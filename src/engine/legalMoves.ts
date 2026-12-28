import { getEarlyPhaseBonus } from './catalog';
import { getNeighbors, getRegionHexes, hexKey } from './hexMath';
import { getMapById } from './maps';
import {
  calculateGreenhousePoints,
  getRegionClosePoints,
  hasKnowledge,
  isZoneFullyCompleted,
} from './scoring';
import type {
  ActionPreview,
  DieValue,
  GameState,
  LegalPlacement,
  PlayerState,
  Tile,
  ZoneType,
} from './types';

/** Circular shift on die values 1..6 */
export function shiftDieValue(base: DieValue, delta: number): DieValue {
  const shifted = ((((base - 1 + delta) % 6) + 6) % 6) + 1;
  return shifted as DieValue;
}

/**
 * Computes minimum Star Dust required to reach target value from die value,
 * considering passive Knowledge tiles (K08: 1 dust = ±1 or ±2; free ±1 for matching action group).
 */
export function getMinDustCost(
  player: PlayerState,
  dieValue: DieValue,
  targetValue: DieValue,
  actionGroup: 'draft' | 'sell' | 'place',
  placeZone?: ZoneType,
): number {
  const rawDiff = Math.abs(dieValue - targetValue);
  const circDiff = Math.min(rawDiff, 6 - rawDiff);
  if (circDiff === 0) return 0;

  let freeAdjust = 0;
  if (actionGroup === 'draft' && hasKnowledge(player, 'K12')) freeAdjust = 1;
  if (actionGroup === 'place' && placeZone === 'hall' && hasKnowledge(player, 'K09')) freeAdjust = 1;
  if (
    actionGroup === 'place' &&
    (placeZone === 'pool' || placeZone === 'greenhouse') &&
    hasKnowledge(player, 'K10')
  ) {
    freeAdjust = 1;
  }
  if (
    actionGroup === 'place' &&
    (placeZone === 'observatory' || placeZone === 'workshop' || placeZone === 'knowledge') &&
    hasKnowledge(player, 'K11')
  ) {
    freeAdjust = 1;
  }

  const remaining = Math.max(0, circDiff - freeAdjust);
  if (remaining === 0) return 0;
  const stepPerDust = hasKnowledge(player, 'K08') ? 2 : 1;
  return Math.ceil(remaining / stepPerDust);
}

export function canAffordShift(
  player: PlayerState,
  dieValue: DieValue,
  dustDelta: number,
  actionGroup: 'draft' | 'sell' | 'place',
  placeZone?: ZoneType,
): boolean {
  const target = shiftDieValue(dieValue, dustDelta);
  const cost = getMinDustCost(player, dieValue, target, actionGroup, placeZone);
  return cost <= player.dust;
}

export function getDustCostForDelta(
  player: PlayerState,
  dieValue: DieValue,
  dustDelta: number,
  actionGroup: 'draft' | 'sell' | 'place',
  placeZone?: ZoneType,
): number {
  const target = shiftDieValue(dieValue, dustDelta);
  return getMinDustCost(player, dieValue, target, actionGroup, placeZone);
}

export function getAdjacentEmptyHexIds(
  mapId: string,
  placedTiles: Record<string, Tile>,
): Set<string> {
  const mapDef = getMapById(mapId);
  const allowed = new Set<string>();
  const builtIds = Object.keys(placedTiles);

  for (const hexId of builtIds) {
    const h = mapDef.hexes.find((x) => x.id === hexId);
    if (!h) continue;
    for (const nb of getNeighbors(h.q, h.r)) {
      const nbId = hexKey(nb.q, nb.r);
      if (!placedTiles[nbId] && mapDef.hexes.some((x) => x.id === nbId)) {
        allowed.add(nbId);
      }
    }
  }
  return allowed;
}

export function previewTilePlacement(
  state: GameState,
  player: PlayerState,
  tile: Tile,
  hexId: string,
): ActionPreview {
  const mapDef = getMapById(player.mapId);
  const hex = mapDef.hexes.find((h) => h.id === hexId)!;
  const regionHexes = getRegionHexes(mapDef.hexes, hex.regionId);

  const floraPoints = calculateGreenhousePoints(player, regionHexes, tile);
  const emptyInRegion = regionHexes.filter((h) => !player.placedTiles[h.id]);
  const willCloseRegion = emptyInRegion.length === 1 && emptyInRegion[0].id === hexId;

  const regionSizePoints = willCloseRegion ? getRegionClosePoints(regionHexes.length) : 0;
  const earlyBonus = willCloseRegion
    ? getEarlyPhaseBonus(state.phase, state.settings.phasesCount)
    : 0;
  const lunaFocusBonus = willCloseRegion && state.lunaFocusZone === hex.zone ? 3 : 0;

  const nextPlaced = { ...player.placedTiles, [hexId]: tile };
  const alreadyCompleted = isZoneFullyCompleted(mapDef, player.placedTiles, hex.zone);
  const willCompleteColor = !alreadyCompleted && isZoneFullyCompleted(mapDef, nextPlaced, hex.zone);

  let colorBonus = 0;
  let lunaShift = 0;
  const extraNotes: string[] = [];

  if (willCompleteColor) {
    if (state.colorFirstClaimed[hex.zone] === undefined) {
      colorBonus = 5;
      lunaShift += 2;
      extraNotes.push('Першим закрив колір (+5, Луна +2)');
    } else if (state.colorSecondClaimed[hex.zone] === undefined) {
      colorBonus = 2;
      extraNotes.push('Другим закрив колір (+2)');
    }
  }

  let lighthouseBonus = 0;
  if (tile.zone === 'observatory') {
    lunaShift += 1;
    extraNotes.push('Бонусна дія 1–6');
  } else if (tile.zone === 'hall' && tile.hallKind === 'lighthouse') {
    lighthouseBonus = 4;
    lunaShift += 1;
  } else if (tile.zone === 'hall' && tile.hallKind === 'chest') {
    extraNotes.push('+4 Зоряного пилу');
  } else if (tile.zone === 'hall' && tile.hallKind === 'treasury') {
    extraNotes.push('+2 Місячні монети');
  } else if (tile.zone === 'pool') {
    extraNotes.push('Есенції + Ініціатива +1');
  } else if (tile.zone === 'workshop') {
    extraNotes.push('+1 монета наприкінці кожної фази');
  } else if (tile.zone === 'knowledge' && tile.knowledgeId) {
    extraNotes.push(tile.knowledgeId);
  }

  if (willCloseRegion) {
    extraNotes.unshift(`Закриє регіон (${regionHexes.length})`);
  }

  const totalPoints =
    floraPoints + regionSizePoints + earlyBonus + lunaFocusBonus + colorBonus + lighthouseBonus;

  return {
    totalPoints,
    floraPoints,
    regionSizePoints,
    earlyBonus,
    lunaFocusBonus,
    colorBonus,
    lighthouseBonus,
    willCloseRegion,
    willCompleteColor,
    lunaShift,
    extraNotes,
  };
}

export function getLegalPlacementsForTile(
  state: GameState,
  player: PlayerState,
  tile: Tile,
  effectiveDie: DieValue | null, // null means any die value allowed (e.g. free Hall/Observatory bonus)
  allowedZones?: ZoneType[],
): LegalPlacement[] {
  if (allowedZones && !allowedZones.includes(tile.zone)) return [];

  const mapDef = getMapById(player.mapId);
  const adjacent = getAdjacentEmptyHexIds(player.mapId, player.placedTiles);
  const canDuplicateHalls = hasKnowledge(player, 'K01');
  const results: LegalPlacement[] = [];

  for (const hex of mapDef.hexes) {
    if (!adjacent.has(hex.id)) continue;
    if (hex.zone !== tile.zone) continue;
    if (effectiveDie !== null && hex.dieValue !== effectiveDie) continue;

    // Glass Hall rule: no duplicate hallKind in the same region unless K01
    if (tile.zone === 'hall' && tile.hallKind && !canDuplicateHalls) {
      const regionHexes = getRegionHexes(mapDef.hexes, hex.regionId);
      const hasSame = regionHexes.some((rh) => {
        const pt = player.placedTiles[rh.id];
        return pt && pt.zone === 'hall' && pt.hallKind === tile.hallKind;
      });
      if (hasSame) continue;
    }

    results.push({
      hexId: hex.id,
      preview: previewTilePlacement(state, player, tile, hex.id),
    });
  }

  return results;
}

export function getLegalPlacementsWithCurrentDust(
  state: GameState,
  player: PlayerState,
  tile: Tile,
  dieValue: DieValue | null,
  freeBonus: boolean,
  allowedZones?: ZoneType[],
): Array<LegalPlacement & { dustCost: number; neededValue: DieValue }> {
  if (allowedZones && !allowedZones.includes(tile.zone)) return [];

  const allHexes = getLegalPlacementsForTile(state, player, tile, null, allowedZones);
  const mapDef = getMapById(player.mapId);

  return allHexes
    .map((lp) => {
      const hex = mapDef.hexes.find((h) => h.id === lp.hexId)!;
      if (freeBonus || dieValue === null) {
        return { ...lp, dustCost: 0, neededValue: hex.dieValue };
      }
      const dustCost = getMinDustCost(player, dieValue, hex.dieValue, 'place', tile.zone);
      return { ...lp, dustCost, neededValue: hex.dieValue };
    })
    .filter((lp) => lp.dustCost <= player.dust);
}

export function getLegalDraftSectors(
  state: GameState,
  player: PlayerState,
  dieValue: DieValue | null,
  freeBonus: boolean,
): Array<{ sector: DieValue; dustCost: number }> {
  const sectors = [1, 2, 3, 4, 5, 6] as DieValue[];
  const out: Array<{ sector: DieValue; dustCost: number }> = [];
  for (const sector of sectors) {
    if (state.market[sector].tiles.length === 0) continue;
    if (freeBonus || dieValue === null) {
      out.push({ sector, dustCost: 0 });
    } else {
      const cost = getMinDustCost(player, dieValue, sector, 'draft');
      if (cost <= player.dust) out.push({ sector, dustCost: cost });
    }
  }
  return out;
}

export function getLegalSellEssences(
  player: PlayerState,
  dieValue: DieValue | null,
  freeBonus: boolean,
): Array<{ essenceType: DieValue; count: number; dustCost: number }> {
  const types = [1, 2, 3, 4, 5, 6] as DieValue[];
  const out: Array<{ essenceType: DieValue; count: number; dustCost: number }> = [];
  for (const essenceType of types) {
    const count = player.essences[essenceType] ?? 0;
    if (count <= 0) continue;
    if (freeBonus || dieValue === null) {
      out.push({ essenceType, count, dustCost: 0 });
    } else {
      const cost = getMinDustCost(player, dieValue, essenceType, 'sell');
      if (cost <= player.dust) out.push({ essenceType, count, dustCost: cost });
    }
  }
  return out;
}

export function getActivePlayer(state: GameState): PlayerState {
  const pid = state.turnOrder[state.activePlayerIndex];
  return state.players[pid];
}

export function hasAnyLegalPlacementFromReserve(
  state: GameState,
  player: PlayerState,
  allowedZones?: ZoneType[],
): boolean {
  for (const tile of player.reserve) {
    if (!tile) continue;
    if (getLegalPlacementsForTile(state, player, tile, null, allowedZones).length > 0) {
      return true;
    }
  }
  return false;
}
