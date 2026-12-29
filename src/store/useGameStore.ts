import { create } from 'zustand';
import { soundEngine } from '../audio/soundEngine';
import { PHASE_GOAL_DEFS } from '../engine/catalog';
import { applyAction, createNewGame } from '../engine/rules';
import { BOARD_MAPS } from '../engine/maps';
import type {
  GameAction,
  GameSettings,
  GameState,
  PhaseGoalId,
  Tile,
  ZoneType,
} from '../engine/types';

export type ViewMode = 'overview' | 'table' | 'myBoard' | 'opponentBoard';
export type ScreenMode = 'lobby' | 'game';

export interface PhaseSummaryInfo {
  finishedPhase: number;
  nextPhase: number;
  goalId: PhaseGoalId;
  goalText: string;
  goalReward: number;
  workshopText: string;
  lunaText: string;
}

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

let toastTimer: number | null = null;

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

  // Modals & UX feedback
  showRulesModal: boolean;
  rulesInitialTab: 'quick' | 'buildings' | 'dice' | 'knowledge' | 'scoring';
  showLogModal: boolean;
  inspectedTile: Tile | null;
  inspectedZone: ZoneType | null;
  passBannerPlayer: string | null;
  rewardToast: { id: number; text: string } | null;
  phaseSummary: PhaseSummaryInfo | null;
  coachHint: string | null;
  showCoachBar: boolean;
  aiThinking: boolean;
  musicEnabled: boolean;
  sfxEnabled: boolean;

  // Actions
  startNewGame: (settings: GameSettings) => void;
  toggleMusic: () => void;
  toggleSfx: () => void;
  toggleCoachBar: () => void;
  setCoachHint: (hint: string | null) => void;
  clearCoachHint: () => void;
  setAiThinking: (thinking: boolean) => void;
  continueSavedGame: () => void;
  returnToLobby: () => void;
  dispatch: (action: GameAction) => void;
  undoStep: () => void;
  clearSelection: () => void;

  setViewMode: (mode: ViewMode) => void;
  selectDie: (dieId: string | null) => void;
  selectReserveSlot: (slot: number | null, keepView?: boolean) => void;
  setConfirmHexId: (hexId: string | null) => void;
  togglePoolSector: (sector: number, maxAdjacent: 1 | 2) => void;
  clearPoolSectors: () => void;
  openReplacePrompt: (prompt: GameStore['replaceSlotPrompt']) => void;
  closeReplacePrompt: () => void;

  openRules: (tab?: GameStore['rulesInitialTab']) => void;
  closeRules: () => void;
  toggleLogModal: (open?: boolean) => void;
  inspectTile: (tile: Tile | null) => void;
  inspectKnowledgeById: (knowledgeId: string) => void;
  inspectZone: (zone: ZoneType | null) => void;
  dismissPassBanner: () => void;
  dismissRewardToast: () => void;
  dismissPhaseSummary: () => void;

  getRandomMapPair: () => [string, string];
}

export const useGameStore = create<GameStore>((set, get) => {
  const showToast = (text: string) => {
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    const id = Date.now();
    set({ rewardToast: { id, text } });
    toastTimer = window.setTimeout(() => {
      if (get().rewardToast?.id === id) {
        set({ rewardToast: null });
      }
    }, 2800);
  };

  return {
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
    rewardToast: null,
    phaseSummary: null,
    coachHint: null,
    showCoachBar: true,
    aiThinking: false,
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

    toggleCoachBar: () => set((s) => ({ showCoachBar: !s.showCoachBar })),
    setCoachHint: (hint) => set({ coachHint: hint, showCoachBar: true }),
    clearCoachHint: () => set({ coachHint: null }),
    setAiThinking: (thinking) => set({ aiThinking: thinking }),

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
        rewardToast: null,
        phaseSummary: null,
        coachHint: null,
        aiThinking: false,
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
        phaseSummary: null,
        coachHint: null,
        aiThinking: false,
      });
    },

    returnToLobby: () => {
      set({
        screen: 'lobby',
        savedGameAvailable: loadSavedGame() !== null,
        replaceSlotPrompt: null,
        confirmHexId: null,
        phaseSummary: null,
        aiThinking: false,
      });
    },

    dispatch: (action) => {
      const { game, turnHistory, astrolabeDieUsedThisTurn } = get();
      if (!game) return;

      const prevActivePid = game.turnOrder[game.activePlayerIndex];
      const prevVp = game.players[prevActivePid].vp;
      const prevPhase = game.phase;
      const prevClosed =
        game.players[0].closedRegions.length + game.players[1].closedRegions.length;
      const prevLuna = game.lunaPosition;

      const next = applyAction(game, action);
      if (next === game) return;

      saveGame(next);

      const newClosed =
        next.players[0].closedRegions.length + next.players[1].closedRegions.length;
      const deltaVp = next.players[prevActivePid].vp - prevVp;
      const isSoloAi = Boolean(
        next.settings.aiDifficulty && next.settings.aiDifficulty !== 'none',
      );

      // Tactile sound + celebratory reward toast
      if (action.type === 'END_TURN') {
        const phaseChanged = next.phase !== prevPhase && next.status === 'playing';
        const roundChanged = next.round !== game.round || phaseChanged;
        soundEngine.playSfx(roundChanged ? 'dice' : 'endTurn');

        if (phaseChanged) {
          const gInst = next.phaseGoals[prevPhase - 1];
          const gDef = PHASE_GOAL_DEFS.find((g) => g.id === gInst?.goalId);
          const gWinner =
            gInst?.winner === 0
              ? next.players[0].name
              : gInst?.winner === 1
                ? next.players[1].name
                : 'Нічия';
          const c0 = next.players[0].coins - game.players[0].coins;
          const c1 = next.players[1].coins - game.players[1].coins;
          const l0 = next.players[0].scoreCategories.lunaBridge - game.players[0].scoreCategories.lunaBridge;
          const l1 = next.players[1].scoreCategories.lunaBridge - game.players[1].scoreCategories.lunaBridge;

          set({
            phaseSummary: {
              finishedPhase: prevPhase,
              nextPhase: next.phase,
              goalId: gInst?.goalId ?? 'mostBuiltThisPhase',
              goalText: gDef
                ? `${gWinner} (${gInst?.scores?.[0] ?? 0}:${gInst?.scores?.[1] ?? 0})`
                : '—',
              goalReward: gInst?.reward ?? 0,
              workshopText: `${next.players[0].name}: +${c0}● · ${next.players[1].name}: +${c1}●`,
              lunaText:
                l0 > 0
                  ? `${next.players[0].name} отримав +${l0} VP`
                  : l1 > 0
                    ? `${next.players[1].name} отримав +${l1} VP`
                    : 'Луна залишилася в центрі (0 VP)',
            },
          });
        }
      } else if (action.type === 'DRAFT_TILE' || action.type === 'LUNA_FREE_DRAFT') {
        soundEngine.playSfx('draft');
      } else if (action.type === 'PLACE_TILE') {
        if (newClosed > prevClosed) {
          soundEngine.playSfx('closeRegion');
          showToast(`+${deltaVp} VP · Регіон закрито!`);
        } else if (next.lunaPosition !== prevLuna) {
          soundEngine.playSfx('luna');
          showToast(deltaVp > 0 ? `+${deltaVp} VP · Луна +1!` : 'Луна ступила до тебе!');
        } else {
          soundEngine.playSfx('place');
          if (deltaVp > 0) showToast(`+${deltaVp} VP`);
        }
      } else if (action.type === 'SELL_ESSENCES') {
        soundEngine.playSfx('sell');
        if (deltaVp > 0) showToast(`+${deltaVp} VP · Продаж Есенцій!`);
      } else if (action.type === 'BUY_ECLIPSE_TILE') {
        soundEngine.playSfx('sell');
      } else if (action.type === 'CLAIM_ECLIPSE_DIE') {
        soundEngine.playSfx('dice');
        showToast('Кубик Затьмарення взято!');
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
          coachHint: null,
          passBannerPlayer:
            next.status === 'playing' && !isSoloAi ? nextActive.name : null,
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
        selectedPoolSectors:
          action.type === 'PICK_POOL_SECTORS' ? [] : get().selectedPoolSectors,
        confirmHexId: null,
        replaceSlotPrompt: null,
        coachHint: null,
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
        coachHint: null,
      });
    },

    clearSelection: () => {
      set({
        selectedReserveSlot: null,
        confirmHexId: null,
        selectedPoolSectors: [],
        replaceSlotPrompt: null,
        coachHint: null,
      });
    },

    setViewMode: (mode) => {
      soundEngine.playSfx('click');
      set({ viewMode: mode, confirmHexId: null });
    },

    selectDie: (dieId) => {
      soundEngine.playSfx('click');
      set({ selectedDieId: dieId, confirmHexId: null, coachHint: null });
    },

    selectReserveSlot: (slot, keepView = false) => {
      soundEngine.playSfx('click');
      const curr = get().selectedReserveSlot;
      const nextSlot = curr === slot ? null : slot;
      set({ selectedReserveSlot: nextSlot, confirmHexId: null, coachHint: null });
      if (!keepView && nextSlot !== null && get().viewMode === 'table') {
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
    inspectKnowledgeById: (knowledgeId) =>
      set({
        inspectedTile: { id: `inspect_${knowledgeId}`, zone: 'knowledge', knowledgeId },
      }),
    inspectZone: (zone) => set({ inspectedZone: zone }),
    dismissPassBanner: () => set({ passBannerPlayer: null }),
    dismissRewardToast: () => set({ rewardToast: null }),
    dismissPhaseSummary: () => set({ phaseSummary: null }),

    getRandomMapPair: () => {
      const ids = BOARD_MAPS.map((m) => m.id);
      const i1 = Math.floor(Math.random() * ids.length);
      let i2 = Math.floor(Math.random() * ids.length);
      if (i2 === i1) i2 = (i1 + 1) % ids.length;
      return [ids[i1], ids[i2]];
    },
  };
});
