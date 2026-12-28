import { KNOWLEDGE_HALL_MAP, REGION_SIZE_POINTS } from './catalog';
import {
  getConnectedObservatories,
  getLongestBuiltChain,
  getRegionHexes,
} from './hexMath';
import { getMapById } from './maps';
import type {
  BoardMapDefinition,
  DieValue,
  GameState,
  MapHexTemplate,
  PhaseGoalId,
  PlayerState,
  ScoreBreakdown,
  Tile,
  ZoneType,
} from './types';

export function countPlacedZone(player: PlayerState, zone: ZoneType): number {
  let c = 0;
  for (const t of Object.values(player.placedTiles)) {
    if (t.zone === zone) c++;
  }
  return c;
}

export function countPlacedHall(player: PlayerState, hallKind: string): number {
  let c = 0;
  for (const t of Object.values(player.placedTiles)) {
    if (t.zone === 'hall' && t.hallKind === hallKind) c++;
  }
  return c;
}

export function hasKnowledge(player: PlayerState, id: string): boolean {
  return player.knowledgeIds.includes(id);
}

/**
 * Calculates Greenhouse flora points when placing a new tile of `floraKind` / `floraCount`
 * inside `regionHexes` (already includes K07 bonus if owned).
 */
export function calculateGreenhousePoints(
  player: PlayerState,
  regionHexes: MapHexTemplate[],
  newTile: Tile,
): number {
  if (newTile.zone !== 'greenhouse' || !newTile.floraKind || !newTile.floraCount) {
    return 0;
  }
  const bonus = hasKnowledge(player, 'K07') ? 1 : 0;
  let total = newTile.floraCount + bonus;
  for (const h of regionHexes) {
    const existing = player.placedTiles[h.id];
    if (
      existing &&
      existing.zone === 'greenhouse' &&
      existing.floraKind === newTile.floraKind &&
      existing.floraCount
    ) {
      total += existing.floraCount + bonus;
    }
  }
  return total;
}

export function getRegionClosePoints(size: number): number {
  return REGION_SIZE_POINTS[size] ?? Math.round((size * (size + 1)) / 2);
}

export function isZoneFullyCompleted(
  mapDef: BoardMapDefinition,
  placedTiles: Record<string, Tile>,
  zone: ZoneType,
): boolean {
  const zoneHexes = mapDef.hexes.filter((h) => h.zone === zone);
  if (zoneHexes.length === 0) return false;
  return zoneHexes.every((h) => Boolean(placedTiles[h.id]));
}

export function evaluatePhaseGoalValue(
  goalId: PhaseGoalId,
  player: PlayerState,
  mapDef: BoardMapDefinition,
): number {
  const tiles = Object.values(player.placedTiles);
  switch (goalId) {
    case 'mostBuiltThisPhase':
      return player.builtThisPhase;
    case 'mostBuiltTotal':
      return tiles.length;
    case 'mostClosedRegions':
      return player.closedRegions.length;
    case 'mostDistinctZones':
      return new Set(tiles.map((t) => t.zone)).size;
    case 'mostSoldEssences':
      return Object.values(player.soldEssences).reduce((a, b) => a + b, 0);
    case 'mostSoldThisPhase':
      return player.soldCountThisPhase;
    case 'mostGlassHalls':
      return tiles.filter((t) => t.zone === 'hall').length;
    case 'mostFloraSpecimens':
      return tiles
        .filter((t) => t.zone === 'greenhouse')
        .reduce((sum, t) => sum + (t.floraCount ?? 0), 0);
    case 'mostObservatoriesWorkshops':
      return tiles.filter((t) => t.zone === 'observatory' || t.zone === 'workshop').length;
    case 'longestChain':
      return getLongestBuiltChain(mapDef.hexes, player.placedTiles);
    case 'mostKnowledge':
      return player.knowledgeIds.length;
    case 'mostDustAndCoins':
      return player.dust + player.coins;
    case 'mostClosedThisPhase':
      return player.closedThisPhase;
    case 'mostPools':
      return tiles.filter((t) => t.zone === 'pool').length;
    case 'mostReserveReady':
      return player.reserve.filter(Boolean).length;
    default:
      return 0;
  }
}

export function computeEndgameKnowledgePoints(player: PlayerState): number {
  let pts = 0;
  for (const kId of player.knowledgeIds) {
    if (kId === 'K15') {
      const uniqueSold = ([1, 2, 3, 4, 5, 6] as DieValue[]).filter(
        (d) => (player.soldEssences[d] ?? 0) > 0,
      ).length;
      pts += uniqueSold * 3;
    } else if (kId in KNOWLEDGE_HALL_MAP) {
      pts += countPlacedHall(player, KNOWLEDGE_HALL_MAP[kId]) * 4;
    } else if (kId === 'K24') {
      pts += countPlacedZone(player, 'observatory') * 4;
    } else if (kId === 'K25') {
      pts += countPlacedZone(player, 'workshop') * 4;
    } else if (kId === 'K26') {
      pts += player.closedRegions.length * 2;
    }
  }
  return pts;
}

export function computePlayerScoreBreakdown(player: PlayerState): ScoreBreakdown {
  const mapDef = getMapById(player.mapId);
  const { count: connectedObs } = getConnectedObservatories(mapDef.hexes, player.placedTiles);
  const constellations = connectedObs * 3;
  const endgameKnowledge = computeEndgameKnowledgePoints(player);
  const unsoldEssences = ([1, 2, 3, 4, 5, 6] as DieValue[]).reduce(
    (sum, d) => sum + (player.essences[d] ?? 0),
    0,
  );
  const leftovers = unsoldEssences + player.coins + Math.floor(player.dust / 2);

  const c = player.scoreCategories;
  const total =
    c.regions +
    c.earlyBonus +
    c.lunaFocus +
    c.flora +
    c.essencesSold +
    c.colorBonuses +
    c.phaseGoals +
    c.lunaBridge +
    c.lighthouse +
    constellations +
    endgameKnowledge +
    leftovers;

  return {
    ...c,
    constellations,
    endgameKnowledge,
    leftovers,
    total,
  };
}

export function computeFinalScores(state: GameState): [ScoreBreakdown, ScoreBreakdown] {
  return [
    computePlayerScoreBreakdown(state.players[0]),
    computePlayerScoreBreakdown(state.players[1]),
  ];
}

/** Helper to check if placing a tile closes its region and how many points that yields */
export function getRegionSizeForHex(mapDef: BoardMapDefinition, regionId: string): number {
  return getRegionHexes(mapDef.hexes, regionId).length;
}
