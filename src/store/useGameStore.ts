import { create } from 'zustand';
import { soundEngine } from '../audio/soundEngine';
import { applyAction, createNewGame } from '../engine/rules';
import { BOARD_MAPS } from '../engine/maps';
import type {
  GameAction,
  GameSettings,
  GameState,
  Tile,
  ZoneType,
} from '../engine/types';

export type ViewMode = 'overview' | 'table' | 'myBoard' | 'opponentBoard';

export type ScreenMode = 'lobby' | 'game';

const STORAGE_KEY = 'lunas-dreams-save-v1';

function loadSavedGame(): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (parsed && parsed.players && parsed.players.length === 2 && parsed.status) {
      return parsed;
    }
  } catch {
    // ignore corrupt save
  }
  return null;
}

function saveGame(state: GameState | null): void {
  try {
    if (!state) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // ignore quota errors
  }
}

function getDefaultViewMode(): ViewMode {
  if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
    return 'overview';
  }
  return 'myBoard';
}

export interface GameStore {
  screen: ScreenMode;
  game: GameState | null;
  savedGameAvailable: boolean;
  turnHistory: GameState[];
  astrolabeDieUsedThisTurn: boolean;
  viewMode: ViewMode;

  // Interactive selections inside current turn
  selectedDieId: string | null;
  selectedReserveSlot: number | null;
  selectedPoolSectors: number[];
  confirmHexId: string | null;
  replaceSlotPrompt: {
    action:
      | { kind: 'draft'; sector: number; tileId: string; dieId: string; useFreeBonusId?: string }
      | { kind: 'eclipse'; tileId: string; fromSector?: number }
      | { kind: 'lunaFree'; bonusId: string; sector: number; tileId: string };
  } | null;

  // Modals
  showRulesModal: boolean;
  rulesInitialTab: 'quick' | 'turn' | 'zones' | 'knowledge' | 'scoring';
  showLogModal: boolean;
  inspectedTile: Tile | null;
  inspectedZone: ZoneType | null;
  passBannerPlayer: string | null;
  musicEnabled: boolean;
  sfxEnabled: boolean;

  // Actions
  startNewGame: (settings: GameSettings) => void;
  toggleMusic: () => void;
  toggleSfx: () => void;
  continueSavedGame: () => void;
  returnToLobby: () => void;
  dispatch: (action: GameAction) => void;
  undoStep: () => void;
  clearSelection: () => void;

  setViewMode: (mode: ViewMode) => void;
  selectDie: (dieId: string | null) => void;
  selectReserveSlot: (slot: number | null) => void;
  setConfirmHexId: (hexId: string | null) => void;
  togglePoolSector: (sector: number, maxAdjacent: 1 | 2) => void;
  clearPoolSectors: () => void;
  openReplacePrompt: (prompt: GameStore['replaceSlotPrompt']) => void;
  closeReplacePrompt: () => void;

  openRules: (tab?: GameStore['rulesInitialTab']) => void;
  closeRules: () => void;
  toggleLogModal: (open?: boolean) => void;
  inspectTile: (tile: Tile | null) => void;
  inspectZone: (zone: ZoneType | null) => void;
  dismissPassBanner: () => void;

  // Helpers
  getRandomMapPair: () => [string, string];
}

export const useGameStore = create<GameStore>((set, get) => ({
  screen: 'lobby',
  game: null,
  savedGameAvailable: typeof window !== 'undefined' ? loadSavedGame() !== null : false,
  turnHistory: [],
  astrolabeDieUsedThisTurn: false,
  viewMode: getDefaultViewMode(),

  selectedDieId: null,
  selectedReserveSlot: null,
  selectedPoolSectors: [],
  confirmHexId: null,
  replaceSlotPrompt: null,

  showRulesModal: false,
  rulesInitialTab: 'quick',
  showLogModal: false,
  inspectedTile: null,
  inspectedZone: null,
  passBannerPlayer: null,
  musicEnabled: soundEngine.isMusicEnabled(),
  sfxEnabled: soundEngine.isSfxEnabled(),

  toggleMusic: () => {
    const next = !get().musicEnabled;
    soundEngine.setMusicEnabled(next);
    set({ musicEnabled: next });
  },

  toggleSfx: () => {
    const next = !get().sfxEnabled;
    soundEngine.setSfxEnabled(next);
    set({ sfxEnabled: next });
  },

  startNewGame: (settings) => {
    soundEngine.unlock();
    soundEngine.playSfx('dice');
    const newGame = createNewGame(settings);
    saveGame(newGame);
    const firstDie =
      newGame.settings.diceMode === 'classic'
        ? newGame.players[0].dice[0]?.id ?? null
        : newGame.astrolabeDice[0]?.id ?? null;

    set({
      screen: 'game',
      game: newGame,
      savedGameAvailable: true,
      turnHistory: [],
      astrolabeDieUsedThisTurn: false,
      viewMode: getDefaultViewMode(),
      selectedDieId: firstDie,
      selectedReserveSlot: null,
      selectedPoolSectors: [],
      confirmHexId: null,
      replaceSlotPrompt: null,
      passBannerPlayer: null,
    });
  },

  continueSavedGame: () => {
    const loaded = loadSavedGame();
    if (!loaded) return;
    const active = loaded.players[loaded.turnOrder[loaded.activePlayerIndex]];
    const firstDie =
      loaded.settings.diceMode === 'classic'
        ? active.dice.find((d) => !d.used)?.id ?? null
        : loaded.astrolabeDice.find((d) => !d.used)?.id ?? null;

    set({
      screen: 'game',
      game: loaded,
      turnHistory: [],
      astrolabeDieUsedThisTurn: false,
      viewMode: getDefaultViewMode(),
      selectedDieId: firstDie,
      selectedReserveSlot: null,
      selectedPoolSectors: [],
      confirmHexId: null,
      replaceSlotPrompt: null,
      passBannerPlayer: null,
    });
  },

  returnToLobby: () => {
    set({
      screen: 'lobby',
      savedGameAvailable: loadSavedGame() !== null,
      replaceSlotPrompt: null,
      confirmHexId: null,
    });
  },

  dispatch: (action) => {
    const { game, turnHistory, astrolabeDieUsedThisTurn } = get();
    if (!game) return;

    const next = applyAction(game, action);
    if (next === game) return;

    saveGame(next);

    // Tactile sound feedback tailored to game action & outcomes
    if (action.type === 'END_TURN') {
      const roundChanged = next.round !== game.round || next.phase !== game.phase;
      soundEngine.playSfx(roundChanged ? 'dice' : 'endTurn');
    } else if (action.type === 'DRAFT_TILE' || action.type === 'LUNA_FREE_DRAFT') {
      soundEngine.playSfx('draft');
    } else if (action.type === 'PLACE_TILE') {
      const closedNew =
        next.players[0].closedRegions.length + next.players[1].closedRegions.length >
        game.players[0].closedRegions.length + game.players[1].closedRegions.length;
      const lunaMoved = next.lunaPosition !== game.lunaPosition;
      if (closedNew) {
        soundEngine.playSfx('closeRegion');
      } else if (lunaMoved) {
        soundEngine.playSfx('luna');
      } else {
        soundEngine.playSfx('place');
      }
    } else if (action.type === 'SELL_ESSENCES' || action.type === 'BUY_ECLIPSE_TILE') {
      soundEngine.playSfx('sell');
    } else if (action.type === 'CLAIM_ECLIPSE_DIE') {
      soundEngine.playSfx('dice');
    } else if (action.type === 'GATHER_DUST' || action.type === 'PICK_POOL_SECTORS') {
      soundEngine.playSfx('draft');
    } else {
      soundEngine.playSfx('click');
    }

    if (action.type === 'END_TURN') {
      const nextActive = next.players[next.turnOrder[next.activePlayerIndex]];
      const autoDie =
        next.settings.diceMode === 'classic'
          ? nextActive.dice.find((d) => !d.used)?.id ?? null
          : next.astrolabeDice.find((d) => !d.used)?.id ?? null;

      set({
        game: next,
        turnHistory: [],
        astrolabeDieUsedThisTurn: false,
        selectedDieId: autoDie,
        selectedReserveSlot: null,
        selectedPoolSectors: [],
        confirmHexId: null,
        replaceSlotPrompt: null,
        passBannerPlayer: next.status === 'playing' ? nextActive.name : null,
      });
      return;
    }

    const usedDieAction =
      action.type === 'DRAFT_TILE' ||
      action.type === 'PLACE_TILE' ||
      action.type === 'SELL_ESSENCES' ||
      action.type === 'GATHER_DUST';

    const usedSharedAstrolabeDie =
      game.settings.diceMode === 'astrolabe' && usedDieAction && !action.useFreeBonusId;

    const nextActive = next.players[next.turnOrder[next.activePlayerIndex]];
    const remainingDie =
      next.settings.diceMode === 'classic'
        ? nextActive.dice.find((d) => !d.used)?.id ?? null
        : next.astrolabeDice.find((d) => !d.used)?.id ?? null;

    set({
      game: next,
      turnHistory: [...turnHistory, game],
      astrolabeDieUsedThisTurn: astrolabeDieUsedThisTurn || usedSharedAstrolabeDie,
      selectedDieId: usedSharedAstrolabeDie ? null : remainingDie,
      selectedReserveSlot:
        action.type === 'PLACE_TILE' ? null : get().selectedReserveSlot,
      selectedPoolSectors: action.type === 'PICK_POOL_SECTORS' ? [] : get().selectedPoolSectors,
      confirmHexId: null,
      replaceSlotPrompt: null,
    });
  },

  undoStep: () => {
    const { turnHistory } = get();
    if (turnHistory.length === 0) return;
    soundEngine.playSfx('undo');
    const prev = turnHistory[turnHistory.length - 1];
    const nextHistory = turnHistory.slice(0, -1);
    saveGame(prev);

    const active = prev.players[prev.turnOrder[prev.activePlayerIndex]];
    const firstDie =
      prev.settings.diceMode === 'classic'
        ? active.dice.find((d) => !d.used)?.id ?? null
        : prev.astrolabeDice.find((d) => !d.used)?.id ?? null;

    // Recompute astrolabe used flag conservatively: if prev has fewer used dice than current turn started with
    const prevUsedCount =
      prev.settings.diceMode === 'astrolabe' ? nextHistory.length > 0 : false;

    set({
      game: prev,
      turnHistory: nextHistory,
      astrolabeDieUsedThisTurn: prevUsedCount && get().astrolabeDieUsedThisTurn,
      selectedDieId: firstDie,
      selectedReserveSlot: null,
      selectedPoolSectors: [],
      confirmHexId: null,
      replaceSlotPrompt: null,
    });
  },

  clearSelection: () => {
    set({
      selectedReserveSlot: null,
      confirmHexId: null,
      selectedPoolSectors: [],
      replaceSlotPrompt: null,
    });
  },

  setViewMode: (mode) => {
    soundEngine.playSfx('click');
    set({ viewMode: mode, confirmHexId: null });
  },

  selectDie: (dieId) => {
    soundEngine.playSfx('click');
    set({ selectedDieId: dieId, confirmHexId: null });
  },

  selectReserveSlot: (slot) => {
    soundEngine.playSfx('click');
    const curr = get().selectedReserveSlot;
    const nextSlot = curr === slot ? null : slot;
    set({ selectedReserveSlot: nextSlot, confirmHexId: null });
    // On single-focus table view, gently jump to my board so player sees legal hexes immediately!
    if (nextSlot !== null && get().viewMode === 'table') {
      set({ viewMode: 'myBoard' });
    }
  },

  setConfirmHexId: (hexId) => set({ confirmHexId: hexId }),

  togglePoolSector: (sector, maxAdjacent) => {
    const curr = get().selectedPoolSectors;
    if (curr.includes(sector)) {
      set({ selectedPoolSectors: curr.filter((s) => s !== sector) });
      return;
    }
    if (maxAdjacent === 1) {
      set({ selectedPoolSectors: [sector] });
      return;
    }
    if (curr.length === 0) {
      set({ selectedPoolSectors: [sector] });
      return;
    }
    const last = curr[curr.length - 1];
    const dist = Math.min(Math.abs(last - sector), 6 - Math.abs(last - sector));
    if (dist === 1 && curr.length < 2) {
      set({ selectedPoolSectors: [...curr, sector] });
    } else {
      set({ selectedPoolSectors: [sector] });
    }
  },

  clearPoolSectors: () => set({ selectedPoolSectors: [] }),

  openReplacePrompt: (prompt) => set({ replaceSlotPrompt: prompt }),
  closeReplacePrompt: () => set({ replaceSlotPrompt: null }),

  openRules: (tab = 'quick') => set({ showRulesModal: true, rulesInitialTab: tab }),
  closeRules: () => set({ showRulesModal: false }),
  toggleLogModal: (open) =>
    set((s) => ({ showLogModal: open !== undefined ? open : !s.showLogModal })),
  inspectTile: (tile) => set({ inspectedTile: tile }),
  inspectZone: (zone) => set({ inspectedZone: zone }),
  dismissPassBanner: () => set({ passBannerPlayer: null }),

  getRandomMapPair: () => {
    const ids = BOARD_MAPS.map((m) => m.id);
    const i1 = Math.floor(Math.random() * ids.length);
    let i2 = Math.floor(Math.random() * ids.length);
    if (i2 === i1) i2 = (i1 + 1) % ids.length;
    return [ids[i1], ids[i2]];
  },
}));
