export type ZoneType =
  | 'observatory'
  | 'greenhouse'
  | 'pool'
  | 'hall'
  | 'workshop'
  | 'knowledge';

export type DieValue = 1 | 2 | 3 | 4 | 5 | 6;

export type PlayerId = 0 | 1;

export type FloraKind = 'orchid' | 'owl' | 'butterfly' | 'stag';

export type HallKind =
  | 'chest'
  | 'treasury'
  | 'atelier'
  | 'portal'
  | 'dome'
  | 'terrace'
  | 'lunaTower'
  | 'lighthouse';

export type DiceMode = 'classic' | 'astrolabe';

export type MapSelectionMode = 'manual' | 'mirror' | 'random' | 'draft';

export interface HexCoord {
  q: number;
  r: number;
}

export interface MapHexTemplate {
  id: string; // "q,r"
  q: number;
  r: number;
  zone: ZoneType;
  dieValue: DieValue;
  regionId: string;
  isStart?: boolean;
}

export interface BoardMapDefinition {
  id: string;
  name: string;
  subtitle: string;
  tacticNote: string;
  difficulty: 1 | 2 | 3;
  hexes: MapHexTemplate[]; // exact 37 hexes
}

export interface Tile {
  id: string;
  zone: ZoneType;
  floraKind?: FloraKind;
  floraCount?: 2 | 3 | 4;
  hallKind?: HallKind;
  knowledgeId?: string;
}

export interface DieSlot {
  id: string;
  value: DieValue;
  used: boolean;
  isEclipse?: boolean;
}

export interface MarketSector {
  tiles: Tile[];
  essences: DieValue[];
}

export interface PendingBonus {
  id: string;
  kind:
    | 'FREE_ANY_ACTION'
    | 'FREE_PLACE_FROM_RESERVE'
    | 'FREE_SELL_ESSENCE'
    | 'PICK_POOL_SECTOR'
    | 'LUNA_FREE_DRAFT';
  allowedZones?: ZoneType[];
  maxAdjacent?: 1 | 2;
  source: string;
}

export interface LogEntry {
  id: string;
  phase: number;
  round: number;
  playerId: PlayerId | null;
  text: string;
  deltaVp?: number;
  timestamp: number;
}

export interface ScoreBreakdown {
  regions: number;
  earlyBonus: number;
  lunaFocus: number;
  flora: number;
  essencesSold: number;
  colorBonuses: number;
  phaseGoals: number;
  lunaBridge: number;
  lighthouse: number;
  constellations: number;
  endgameKnowledge: number;
  leftovers: number;
  total: number;
}

export interface PlayerState {
  id: PlayerId;
  name: string;
  mapId: string;
  vp: number;
  dust: number;
  coins: number;
  essences: Record<DieValue, number>;
  soldEssences: Record<DieValue, number>;
  reserve: (Tile | null)[]; // length 3
  placedTiles: Record<string, Tile>; // hexId -> Tile
  closedRegions: string[];
  knowledgeIds: string[];
  dice: DieSlot[];
  boughtEclipseThisTurn: boolean;
  builtThisPhase: number;
  soldCountThisPhase: number;
  closedThisPhase: number;
  scoreCategories: Omit<ScoreBreakdown, 'constellations' | 'endgameKnowledge' | 'leftovers' | 'total'>;
}

export type PhaseGoalId =
  | 'mostBuiltTotal'
  | 'mostBuiltThisPhase'
  | 'mostClosedRegions'
  | 'mostDistinctZones'
  | 'mostSoldEssences'
  | 'mostSoldThisPhase'
  | 'mostGlassHalls'
  | 'mostFloraSpecimens'
  | 'mostObservatoriesWorkshops'
  | 'longestChain'
  | 'mostKnowledge'
  | 'mostDustAndCoins'
  | 'mostClosedThisPhase'
  | 'mostPools'
  | 'mostReserveReady';

export interface PhaseGoalInstance {
  phase: number;
  goalId: PhaseGoalId;
  reward: number;
  winner?: PlayerId | 'tie';
  scores?: [number, number];
}

export type AiDifficulty = 'none' | 'apprentice' | 'astronomer' | 'grandmaster';

export interface GameSettings {
  phasesCount: 3 | 5;
  diceMode: DiceMode;
  mapSelectionMode: MapSelectionMode;
  playerNames: [string, string];
  selectedMapIds: [string, string];
  seed: number;
  aiDifficulty?: AiDifficulty;
}

export interface GameState {
  settings: GameSettings;
  phase: number; // 1..phasesCount
  round: number; // 1..5
  turnOrder: [PlayerId, PlayerId];
  activePlayerIndex: 0 | 1; // index into turnOrder
  players: [PlayerState, PlayerState];
  market: Record<DieValue, MarketSector>;
  eclipseMarket: Tile[];
  eclipseDie: DieValue;
  eclipseDieClaimedBy: PlayerId | null;
  astrolabeDice: DieSlot[]; // used when diceMode === 'astrolabe'
  astrolabeDraftCount: number; // 0..4 in current round
  phaseEssencesQueue: DieValue[];
  phaseGoals: PhaseGoalInstance[];
  lunaPosition: number; // -3..3 (negative = P0 side, positive = P1 side)
  lunaFocusZone: ZoneType;
  colorFirstClaimed: Partial<Record<ZoneType, PlayerId>>;
  colorSecondClaimed: Partial<Record<ZoneType, PlayerId>>;
  pendingBonuses: PendingBonus[];
  tileBag: Record<ZoneType, Tile[]>;
  turnActionsLog: LogEntry[];
  historyLog: LogEntry[];
  lastTurnSummary: { playerId: PlayerId; entries: LogEntry[] } | null;
  status: 'playing' | 'finished';
  rngState: number;
  nextIdCounter: number;
  scoreBreakdown?: [ScoreBreakdown, ScoreBreakdown];
  winner?: PlayerId | 'tie';
}

export interface ActionPreview {
  totalPoints: number;
  floraPoints: number;
  regionSizePoints: number;
  earlyBonus: number;
  lunaFocusBonus: number;
  colorBonus: number;
  lighthouseBonus: number;
  willCloseRegion: boolean;
  willCompleteColor: boolean;
  lunaShift: number;
  extraNotes: string[];
}

export interface LegalPlacement {
  hexId: string;
  preview: ActionPreview;
}

export interface KnowledgeDef {
  id: string;
  name: string;
  kind: 'passive' | 'endgame';
  microBadge: string;
  shortText: string;
  description: string;
}

export interface HallDef {
  kind: HallKind;
  name: string;
  shortText: string;
  description: string;
}

export interface PhaseGoalDef {
  id: PhaseGoalId;
  name: string;
  shortText: string;
}

export type GameAction =
  | {
      type: 'DRAFT_TILE';
      dieId: string;
      sector: DieValue;
      tileId: string;
      dustDelta: number;
      replaceSlot?: number;
      useFreeBonusId?: string;
    }
  | {
      type: 'PLACE_TILE';
      dieId: string;
      reserveSlot: number;
      hexId: string;
      dustDelta: number;
      useFreeBonusId?: string;
    }
  | {
      type: 'SELL_ESSENCES';
      dieId: string;
      essenceType: DieValue;
      dustDelta: number;
      useFreeBonusId?: string;
    }
  | {
      type: 'GATHER_DUST';
      dieId: string;
      useFreeBonusId?: string;
    }
  | {
      type: 'BUY_ECLIPSE_TILE';
      tileId: string;
      fromSector?: DieValue; // allowed with K06
      replaceSlot?: number;
    }
  | {
      type: 'CLAIM_ECLIPSE_DIE';
    }
  | {
      type: 'PICK_POOL_SECTORS';
      bonusId: string;
      sectors: DieValue[];
    }
  | {
      type: 'LUNA_FREE_DRAFT';
      bonusId: string;
      sector: DieValue;
      tileId: string;
      replaceSlot?: number;
    }
  | {
      type: 'SKIP_PENDING_BONUS';
      bonusId: string;
    }
  | {
      type: 'END_TURN';
    };
