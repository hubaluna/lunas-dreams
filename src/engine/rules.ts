import {
  buildInitialTileBags,
  describeTile,
  getEarlyPhaseBonus,
  getPhaseGoalReward,
  HALL_DEFS,
  PHASE_GOAL_DEFS,
  rollDie,
  shuffleWithSeed,
  ZONE_LIST,
  ZONES,
} from './catalog';
import { getRegionHexes } from './hexMath';
import {
  getAdjacentEmptyHexIds,
  getMinDustCost,
  hasAnyLegalPlacementFromReserve,
  previewTilePlacement,
  shiftDieValue,
} from './legalMoves';
import { BOARD_MAPS, getMapById } from './maps';
import {
  calculateGreenhousePoints,
  computeFinalScores,
  countPlacedZone,
  evaluatePhaseGoalValue,
  getRegionClosePoints,
  hasKnowledge,
  isZoneFullyCompleted,
} from './scoring';
import type {
  DieSlot,
  DieValue,
  GameAction,
  GameSettings,
  GameState,
  LogEntry,
  MarketSector,
  PendingBonus,
  PhaseGoalInstance,
  PlayerId,
  PlayerState,
  Tile,
  ZoneType,
} from './types';

function emptyEssenceMap(): Record<DieValue, number> {
  return { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
}

function emptyMarket(): Record<DieValue, MarketSector> {
  return {
    1: { tiles: [], essences: [] },
    2: { tiles: [], essences: [] },
    3: { tiles: [], essences: [] },
    4: { tiles: [], essences: [] },
    5: { tiles: [], essences: [] },
    6: { tiles: [], essences: [] },
  };
}

function cloneState(state: GameState): GameState {
  return structuredClone(state);
}

function makeLog(
  state: GameState,
  playerId: PlayerId | null,
  text: string,
  deltaVp?: number,
): LogEntry {
  const entry: LogEntry = {
    id: `log_${state.nextIdCounter++}`,
    phase: state.phase,
    round: state.round,
    playerId,
    text,
    deltaVp,
    timestamp: Date.now(),
  };
  state.historyLog.push(entry);
  if (playerId !== null) {
    state.turnActionsLog.push(entry);
  }
  return entry;
}

function makePending(
  state: GameState,
  spec: Omit<PendingBonus, 'id'>,
): PendingBonus {
  return {
    id: `bn_${state.nextIdCounter++}`,
    ...spec,
  };
}

function drawTileFromBag(state: GameState, zone: ZoneType): Tile | null {
  const bag = state.tileBag[zone];
  if (bag.length > 0) return bag.pop()!;
  // Fallback: pull from largest remaining bag so late phases never leave empty holes
  const zonesBySize = [...ZONE_LIST].sort(
    (a, b) => state.tileBag[b].length - state.tileBag[a].length,
  );
  const donor = zonesBySize[0];
  if (state.tileBag[donor].length > 0) {
    return state.tileBag[donor].pop()!;
  }
  return null;
}

function populatePhaseMarket(state: GameState): void {
  // Retain leftover essences on sectors (like CoB shipping depot!), replace tiles
  const freshZones: ZoneType[] = [
    'observatory',
    'greenhouse',
    'greenhouse',
    'pool',
    'pool',
    'hall',
    'hall',
    'hall',
    'workshop',
    'knowledge',
    'knowledge',
    'observatory',
  ];
  const shZones = shuffleWithSeed(freshZones, state.rngState);
  state.rngState = shZones.rngState;

  let zIdx = 0;
  for (const s of [1, 2, 3, 4, 5, 6] as DieValue[]) {
    const tiles: Tile[] = [];
    for (let k = 0; k < 2; k++) {
      const z = shZones.items[zIdx++ % shZones.items.length];
      const t = drawTileFromBag(state, z);
      if (t) tiles.push(t);
    }
    state.market[s].tiles = tiles;
  }

  // Eclipse market: 4 tiles (diverse zones)
  const eclipseZones: ZoneType[] = ['hall', 'greenhouse', 'knowledge', 'pool'];
  const eSh = shuffleWithSeed(eclipseZones, state.rngState);
  state.rngState = eSh.rngState;
  const eTiles: Tile[] = [];
  for (const z of eSh.items) {
    const t = drawTileFromBag(state, z);
    if (t) eTiles.push(t);
  }
  state.eclipseMarket = eTiles;

  // 5 essences for the 5 rounds of this phase
  const eQueue: DieValue[] = [];
  for (let i = 0; i < 5; i++) {
    const r = rollDie(state.rngState);
    state.rngState = r.rngState;
    eQueue.push(r.value);
  }
  state.phaseEssencesQueue = eQueue;

  // Rotate Luna's Focus Zone for this phase
  const focusZones = shuffleWithSeed(ZONE_LIST, state.rngState);
  state.rngState = focusZones.rngState;
  state.lunaFocusZone = focusZones.items[0];
}

function rollRoundDice(state: GameState): void {
  // Roll Eclipse Die (determines where round's Star Essence lands, and in classic mode can be claimed)
  const ec = rollDie(state.rngState);
  state.rngState = ec.rngState;
  state.eclipseDie = ec.value;
  state.eclipseDieClaimedBy = null;

  // Drop essence of the round into matching sector
  const roundEssence = state.phaseEssencesQueue.shift();
  if (roundEssence) {
    state.market[ec.value].essences.push(roundEssence);
  }

  if (state.settings.diceMode === 'classic') {
    for (const pid of [0, 1] as PlayerId[]) {
      const d1 = rollDie(state.rngState);
      state.rngState = d1.rngState;
      const d2 = rollDie(state.rngState);
      state.rngState = d2.rngState;
      state.players[pid].dice = [
        { id: `d_${state.phase}_${state.round}_${pid}_0`, value: d1.value, used: false },
        { id: `d_${state.phase}_${state.round}_${pid}_1`, value: d2.value, used: false },
      ];
    }
    state.astrolabeDice = [];
    state.astrolabeDraftCount = 0;
  } else {
    // Astrolabe shared pool: 4 dice drafted alternating (A, B, A, B)
    const pool: DieSlot[] = [];
    for (let i = 0; i < 4; i++) {
      const dr = rollDie(state.rngState);
      state.rngState = dr.rngState;
      pool.push({ id: `ad_${state.phase}_${state.round}_${i}`, value: dr.value, used: false });
    }
    state.astrolabeDice = pool;
    state.astrolabeDraftCount = 0;
    state.players[0].dice = [];
    state.players[1].dice = [];
  }

  state.players[0].boughtEclipseThisTurn = false;
  state.players[1].boughtEclipseThisTurn = false;
}

function shiftLuna(state: GameState, playerId: PlayerId, steps: number): void {
  const dir = playerId === 0 ? -1 : 1;
  state.lunaPosition = Math.max(-3, Math.min(3, state.lunaPosition + dir * steps));
}

function putTileIntoReserve(player: PlayerState, tile: Tile, replaceSlot?: number): boolean {
  const emptyIdx = player.reserve.findIndex((s) => s === null);
  if (emptyIdx !== -1) {
    player.reserve[emptyIdx] = tile;
    return true;
  }
  if (replaceSlot !== undefined && replaceSlot >= 0 && replaceSlot <= 2) {
    player.reserve[replaceSlot] = tile;
    return true;
  }
  // Fallback: replace slot 0
  player.reserve[0] = tile;
  return true;
}

function resolveMapSelection(settings: GameSettings): {
  mapIds: [string, string];
  rngState: number;
} {
  let s = (settings.seed >>> 0) || 1234567;
  if (settings.mapSelectionMode === 'mirror') {
    const id = settings.selectedMapIds[0] || BOARD_MAPS[0].id;
    return { mapIds: [id, id], rngState: s };
  }
  if (settings.mapSelectionMode === 'random') {
    const sh = shuffleWithSeed(
      BOARD_MAPS.map((m) => m.id),
      s,
    );
    return { mapIds: [sh.items[0], sh.items[1]], rngState: sh.rngState };
  }
  return {
    mapIds: [
      settings.selectedMapIds[0] || BOARD_MAPS[0].id,
      settings.selectedMapIds[1] || BOARD_MAPS[1].id,
    ],
    rngState: s,
  };
}

export function createNewGame(settings: GameSettings): GameState {
  const { mapIds, rngState: seedAfterMaps } = resolveMapSelection(settings);
  const { bags, rngState: seedAfterBags } = buildInitialTileBags(seedAfterMaps);

  // Pick phase goals
  const goalSh = shuffleWithSeed(PHASE_GOAL_DEFS, seedAfterBags);
  let rngState = goalSh.rngState;
  const phaseGoals: PhaseGoalInstance[] = goalSh.items
    .slice(0, settings.phasesCount)
    .map((g, idx) => ({
      phase: idx + 1,
      goalId: g.id,
      reward: getPhaseGoalReward(idx + 1, settings.phasesCount),
    }));

  const makePlayer = (id: PlayerId, name: string, mapId: string): PlayerState => {
    const mapDef = getMapById(mapId);
    const startHex = mapDef.hexes.find((h) => h.isStart) ?? mapDef.hexes[0];
    const startTile: Tile = { id: `start_obs_${id}`, zone: 'observatory' };
    const essences = emptyEssenceMap();
    // 3 starting random essences per player
    for (let i = 0; i < 3; i++) {
      const r = rollDie(rngState);
      rngState = r.rngState;
      essences[r.value]++;
    }

    const placedTiles: Record<string, Tile> = { [startHex.id]: startTile };
    const startRegion = getRegionHexes(mapDef.hexes, startHex.regionId);
    const closedRegions = startRegion.length === 1 ? [startHex.regionId] : [];

    return {
      id,
      name: name.trim() || (id === 0 ? 'Гравець 1' : 'Гравець 2'),
      mapId: mapDef.id,
      vp: 0,
      dust: id === 0 ? 1 : 2,
      coins: 1,
      essences,
      soldEssences: emptyEssenceMap(),
      reserve: [null, null, null],
      placedTiles,
      closedRegions,
      knowledgeIds: [],
      dice: [],
      boughtEclipseThisTurn: false,
      builtThisPhase: 0,
      soldCountThisPhase: 0,
      closedThisPhase: 0,
      scoreCategories: {
        regions: 0,
        earlyBonus: 0,
        lunaFocus: 0,
        flora: 0,
        essencesSold: 0,
        colorBonuses: 0,
        phaseGoals: 0,
        lunaBridge: 0,
        lighthouse: 0,
      },
    };
  };

  const p0 = makePlayer(0, settings.playerNames[0], mapIds[0]);
  const p1 = makePlayer(1, settings.playerNames[1], mapIds[1]);

  const state: GameState = {
    settings: { ...settings, selectedMapIds: mapIds },
    phase: 1,
    round: 1,
    turnOrder: [0, 1],
    activePlayerIndex: 0,
    players: [p0, p1],
    market: emptyMarket(),
    eclipseMarket: [],
    eclipseDie: 1,
    eclipseDieClaimedBy: null,
    astrolabeDice: [],
    astrolabeDraftCount: 0,
    phaseEssencesQueue: [],
    phaseGoals,
    lunaPosition: 0,
    lunaFocusZone: 'observatory',
    colorFirstClaimed: {},
    colorSecondClaimed: {},
    pendingBonuses: [],
    tileBag: bags,
    turnActionsLog: [],
    historyLog: [],
    lastTurnSummary: null,
    status: 'playing',
    rngState,
    nextIdCounter: 1,
  };

  populatePhaseMarket(state);
  rollRoundDice(state);
  makeLog(state, null, `Початок партії! Фаза I · Погляд Луни: ${ZONES[state.lunaFocusZone].name}.`);

  return state;
}

function consumeDieOrBonus(
  state: GameState,
  player: PlayerState,
  dieId: string,
  useFreeBonusId?: string,
): { ok: boolean; dieValue: DieValue | null; isFreeBonus: boolean } {
  if (useFreeBonusId) {
    const bIdx = state.pendingBonuses.findIndex((b) => b.id === useFreeBonusId);
    if (bIdx === -1) return { ok: false, dieValue: null, isFreeBonus: false };
    state.pendingBonuses.splice(bIdx, 1);
    return { ok: true, dieValue: null, isFreeBonus: true };
  }

  if (state.settings.diceMode === 'astrolabe') {
    const slot = state.astrolabeDice.find((d) => d.id === dieId && !d.used);
    if (!slot) return { ok: false, dieValue: null, isFreeBonus: false };
    slot.used = true;
    state.astrolabeDraftCount++;
    return { ok: true, dieValue: slot.value, isFreeBonus: false };
  }

  const slot = player.dice.find((d) => d.id === dieId && !d.used);
  if (!slot) return { ok: false, dieValue: null, isFreeBonus: false };
  slot.used = true;
  return { ok: true, dieValue: slot.value, isFreeBonus: false };
}

function handleSellEssence(
  state: GameState,
  player: PlayerState,
  essenceType: DieValue,
): { ok: boolean; soldCount: number } {
  const count = player.essences[essenceType] ?? 0;
  if (count <= 0) return { ok: false, soldCount: 0 };

  player.essences[essenceType] = 0;
  player.soldEssences[essenceType] = (player.soldEssences[essenceType] ?? 0) + count;
  player.soldCountThisPhase += count;

  const vp = count * 2;
  player.vp += vp;
  player.scoreCategories.essencesSold += vp;

  const coinGain = hasKnowledge(player, 'K03') ? 2 : 1;
  player.coins += coinGain;
  if (hasKnowledge(player, 'K04')) {
    player.dust += 1;
  }

  makeLog(
    state,
    player.id,
    `Продав ${count}× Есенцію (${essenceType}) → +${vp} VP, +${coinGain} мон.${hasKnowledge(player, 'K04') ? ', +1 пил' : ''}`,
    vp,
  );
  return { ok: true, soldCount: count };
}

function resolveEndOfPhase(state: GameState): void {
  // 1. Workshop income
  for (const pid of [0, 1] as PlayerId[]) {
    const p = state.players[pid];
    const ws = countPlacedZone(p, 'workshop');
    if (ws > 0) {
      p.coins += ws;
      const dustGain = hasKnowledge(p, 'K02') ? ws : 0;
      p.dust += dustGain;
      makeLog(
        state,
        pid,
        `Майстерні (${ws}) принесли +${ws} монет${dustGain ? ` і +${dustGain} пилу` : ''}.`,
      );
    }
  }

  // 2. Phase Goal evaluation
  const goal = state.phaseGoals[state.phase - 1];
  if (goal) {
    const s0 = evaluatePhaseGoalValue(goal.goalId, state.players[0], getMapById(state.players[0].mapId));
    const s1 = evaluatePhaseGoalValue(goal.goalId, state.players[1], getMapById(state.players[1].mapId));
    goal.scores = [s0, s1];

    if (s0 > s1 && s0 > 0) {
      goal.winner = 0;
      state.players[0].vp += goal.reward;
      state.players[0].scoreCategories.phaseGoals += goal.reward;
      makeLog(state, 0, `Ціль Фази: +${goal.reward} VP (${s0} проти ${s1})`, goal.reward);
    } else if (s1 > s0 && s1 > 0) {
      goal.winner = 1;
      state.players[1].vp += goal.reward;
      state.players[1].scoreCategories.phaseGoals += goal.reward;
      makeLog(state, 1, `Ціль Фази: +${goal.reward} VP (${s1} проти ${s0})`, goal.reward);
    } else if (s0 === s1 && s0 > 0) {
      goal.winner = 'tie';
      const split = Math.floor(goal.reward / 2);
      for (const pid of [0, 1] as PlayerId[]) {
        state.players[pid].vp += split;
        state.players[pid].scoreCategories.phaseGoals += split;
      }
      makeLog(state, null, `Ціль Фази — нічия (${s0}:${s1}), обидва по +${split} VP.`, split);
    } else {
      goal.winner = 'tie';
      makeLog(state, null, `Ціль Фази не виконана (0:0).`);
    }
  }

  // 3. Luna Bridge reward
  let grantLunaFreeDraftTo: PlayerId | null = null;
  if (state.lunaPosition !== 0) {
    const holder: PlayerId = state.lunaPosition < 0 ? 0 : 1;
    const dist = Math.abs(state.lunaPosition);
    const p = state.players[holder];
    if (dist === 1) {
      p.vp += 2;
      p.scoreCategories.lunaBridge += 2;
      makeLog(state, holder, `Міст Луни (+1): +2 VP.`, 2);
    } else if (dist === 2) {
      p.vp += 4;
      p.scoreCategories.lunaBridge += 4;
      p.dust += 1;
      makeLog(state, holder, `Міст Луни (+2): +4 VP і +1 пил.`, 4);
    } else {
      p.vp += 6;
      p.scoreCategories.lunaBridge += 6;
      grantLunaFreeDraftTo = holder;
      // Retreat Luna back toward center to avoid permanent snowball
      state.lunaPosition = holder === 0 ? -1 : 1;
      makeLog(state, holder, `Повне покровительство Луни (+3): +6 VP і безкоштовна плитка!`, 6);
    }
  }

  // Reset per-phase counters
  for (const pid of [0, 1] as PlayerId[]) {
    state.players[pid].builtThisPhase = 0;
    state.players[pid].soldCountThisPhase = 0;
    state.players[pid].closedThisPhase = 0;
  }

  // 4. Advance Phase or Finish Game
  if (state.phase >= state.settings.phasesCount) {
    state.status = 'finished';
    const [b0, b1] = computeFinalScores(state);
    state.scoreBreakdown = [b0, b1];
    state.players[0].vp = b0.total;
    state.players[1].vp = b1.total;
    if (b0.total > b1.total) state.winner = 0;
    else if (b1.total > b0.total) state.winner = 1;
    else state.winner = 'tie';
    makeLog(state, null, `Партію завершено! Рахунок: ${b0.total} — ${b1.total}.`);
    return;
  }

  state.phase += 1;
  state.round = 1;
  populatePhaseMarket(state);
  rollRoundDice(state);
  state.activePlayerIndex = 0;
  if (grantLunaFreeDraftTo !== null) {
    // Give the Luna bonus player the first turn if desired or enqueue when their turn comes
    if (state.turnOrder[0] !== grantLunaFreeDraftTo) {
      state.activePlayerIndex = 1;
    }
    state.pendingBonuses.push(
      makePending(state, {
        kind: 'LUNA_FREE_DRAFT',
        source: 'Покровительство Луни',
      }),
    );
  }

  makeLog(
    state,
    null,
    `Початок Фази ${['I', 'II', 'III', 'IV', 'V'][state.phase - 1]} · Погляд Луни: ${ZONES[state.lunaFocusZone].name}.`,
  );
}

function advanceTurn(state: GameState): void {
  const currPid = state.turnOrder[state.activePlayerIndex];
  if (state.turnActionsLog.length > 0) {
    state.lastTurnSummary = {
      playerId: currPid,
      entries: [...state.turnActionsLog],
    };
  }
  state.turnActionsLog = [];
  state.players[currPid].boughtEclipseThisTurn = false;
  // Clear any unspent pending bonuses at end of turn so next player starts clean
  state.pendingBonuses = [];

  if (state.settings.diceMode === 'astrolabe') {
    // In astrolabe mode, players alternate drafting 1 die at a time until all 4 are gone
    const unusedLeft = state.astrolabeDice.some((d) => !d.used);
    if (unusedLeft) {
      state.activePlayerIndex = state.activePlayerIndex === 0 ? 1 : 0;
      return;
    }
  } else {
    if (state.activePlayerIndex === 0) {
      state.activePlayerIndex = 1;
      return;
    }
  }

  // Round completed!
  if (state.round < 5) {
    state.round += 1;
    state.activePlayerIndex = 0;
    rollRoundDice(state);
    makeLog(state, null, `Раунд ${state.round}/5.`);
  } else {
    resolveEndOfPhase(state);
  }
}

export function applyAction(inputState: GameState, action: GameAction): GameState {
  if (inputState.status === 'finished') return inputState;

  const state = cloneState(inputState);
  const activePid = state.turnOrder[state.activePlayerIndex];
  const player = state.players[activePid];

  switch (action.type) {
    case 'CLAIM_ECLIPSE_DIE': {
      if (state.settings.diceMode !== 'classic') return inputState;
      if (state.eclipseDieClaimedBy !== null) return inputState;
      if (player.dust < 1) return inputState;

      player.dust -= 1;
      state.eclipseDieClaimedBy = activePid;
      player.dice.push({
        id: `d_ec_${state.phase}_${state.round}`,
        value: state.eclipseDie,
        used: false,
        isEclipse: true,
      });
      makeLog(
        state,
        activePid,
        `Викликав Кубик Затьмарення (${state.eclipseDie}) за 1 пил.`,
      );
      return state;
    }

    case 'DRAFT_TILE': {
      const sectorTiles = state.market[action.sector].tiles;
      const tIdx = sectorTiles.findIndex((t) => t.id === action.tileId);
      if (tIdx === -1) return inputState;

      const consumed = consumeDieOrBonus(state, player, action.dieId, action.useFreeBonusId);
      if (!consumed.ok) return inputState;

      if (!consumed.isFreeBonus && consumed.dieValue !== null) {
        const expected = shiftDieValue(consumed.dieValue, action.dustDelta);
        if (expected !== action.sector) return inputState;
        const cost = getMinDustCost(player, consumed.dieValue, action.sector, 'draft');
        if (cost > player.dust) return inputState;
        player.dust -= cost;
      }

      const [tile] = sectorTiles.splice(tIdx, 1);
      putTileIntoReserve(player, tile, action.replaceSlot);
      makeLog(state, activePid, `Взяв із сектору ${action.sector}: ${describeTile(tile).title}.`);
      return state;
    }

    case 'LUNA_FREE_DRAFT': {
      const bIdx = state.pendingBonuses.findIndex(
        (b) => b.id === action.bonusId && b.kind === 'LUNA_FREE_DRAFT',
      );
      if (bIdx === -1) return inputState;
      const sectorTiles = state.market[action.sector].tiles;
      const tIdx = sectorTiles.findIndex((t) => t.id === action.tileId);
      if (tIdx === -1) return inputState;

      state.pendingBonuses.splice(bIdx, 1);
      const [tile] = sectorTiles.splice(tIdx, 1);
      putTileIntoReserve(player, tile, action.replaceSlot);
      makeLog(
        state,
        activePid,
        `Бонус Луни: безкоштовно взяв ${describeTile(tile).title} (сектор ${action.sector}).`,
      );
      return state;
    }

    case 'BUY_ECLIPSE_TILE': {
      if (player.boughtEclipseThisTurn || player.coins < 2) return inputState;

      let tile: Tile | undefined;
      if (action.fromSector) {
        if (!hasKnowledge(player, 'K06')) return inputState;
        const sTiles = state.market[action.fromSector].tiles;
        const idx = sTiles.findIndex((t) => t.id === action.tileId);
        if (idx === -1) return inputState;
        [tile] = sTiles.splice(idx, 1);
      } else {
        const idx = state.eclipseMarket.findIndex((t) => t.id === action.tileId);
        if (idx === -1) return inputState;
        [tile] = state.eclipseMarket.splice(idx, 1);
      }
      if (!tile) return inputState;

      player.coins -= 2;
      player.boughtEclipseThisTurn = true;
      putTileIntoReserve(player, tile, action.replaceSlot);
      makeLog(state, activePid, `Купив за 2 монети: ${describeTile(tile).title}.`);
      return state;
    }

    case 'PLACE_TILE': {
      const tile = player.reserve[action.reserveSlot];
      if (!tile) return inputState;

      const mapDef = getMapById(player.mapId);
      const hex = mapDef.hexes.find((h) => h.id === action.hexId);
      if (!hex || player.placedTiles[hex.id] || hex.zone !== tile.zone) return inputState;

      // Enforce adjacency to an already built hex
      const adjacentEmpty = getAdjacentEmptyHexIds(player.mapId, player.placedTiles);
      if (!adjacentEmpty.has(hex.id)) return inputState;

      // Verify bonus allowedZones if using a pending bonus
      if (action.useFreeBonusId) {
        const pb = state.pendingBonuses.find((b) => b.id === action.useFreeBonusId);
        if (!pb) return inputState;
        if (
          pb.kind === 'FREE_PLACE_FROM_RESERVE' &&
          pb.allowedZones &&
          !pb.allowedZones.includes(tile.zone)
        ) {
          return inputState;
        }
      }

      // Check adjacency
      const previewCheck = previewTilePlacement(state, player, tile, hex.id);
      // Verify no duplicate Hall in same region (unless K01)
      const regionHexes = getRegionHexes(mapDef.hexes, hex.regionId);
      if (tile.zone === 'hall' && tile.hallKind && !hasKnowledge(player, 'K01')) {
        const dup = regionHexes.some((rh) => {
          const ex = player.placedTiles[rh.id];
          return ex && ex.zone === 'hall' && ex.hallKind === tile.hallKind;
        });
        if (dup) return inputState;
      }

      const consumed = consumeDieOrBonus(state, player, action.dieId, action.useFreeBonusId);
      if (!consumed.ok) return inputState;

      if (!consumed.isFreeBonus && consumed.dieValue !== null) {
        const expected = shiftDieValue(consumed.dieValue, action.dustDelta);
        if (expected !== hex.dieValue) return inputState;
        const cost = getMinDustCost(player, consumed.dieValue, hex.dieValue, 'place', tile.zone);
        if (cost > player.dust) return inputState;
        player.dust -= cost;
      }

      // Place tile
      player.reserve[action.reserveSlot] = null;
      player.placedTiles[hex.id] = tile;
      player.builtThisPhase += 1;

      let totalDeltaVp = 0;
      const notes: string[] = [];

      // Immediate Zone Effects
      if (tile.zone === 'observatory') {
        shiftLuna(state, activePid, 1);
        state.pendingBonuses.push(
          makePending(state, { kind: 'FREE_ANY_ACTION', source: 'Обсерваторія' }),
        );
        notes.push('бонус 1–6, Луна +1');
      } else if (tile.zone === 'greenhouse') {
        const fp = calculateGreenhousePoints(player, regionHexes, tile);
        player.vp += fp;
        player.scoreCategories.flora += fp;
        totalDeltaVp += fp;
        notes.push(`+${fp} флора`);
      } else if (tile.zone === 'pool') {
        // Advance initiative: if behind opponent, swap turnOrder & shift Luna +1!
        if (state.turnOrder[0] !== activePid) {
          state.turnOrder = [activePid, state.turnOrder[0]];
          state.activePlayerIndex = 0;
          shiftLuna(state, activePid, 1);
          notes.push('першість ходу + Луна +1');
        }
        const hasAnyEssence = ([1, 2, 3, 4, 5, 6] as DieValue[]).some(
          (s) => state.market[s].essences.length > 0,
        );
        if (hasAnyEssence) {
          state.pendingBonuses.push(
            makePending(state, {
              kind: 'PICK_POOL_SECTOR',
              maxAdjacent: hasKnowledge(player, 'K05') ? 2 : 1,
              source: 'Озеро Снів',
            }),
          );
        }
      } else if (tile.zone === 'hall' && tile.hallKind) {
        const hd = HALL_DEFS[tile.hallKind];
        notes.push(hd.name);
        switch (tile.hallKind) {
          case 'chest':
            player.dust += 4;
            break;
          case 'treasury':
            player.coins += 2;
            break;
          case 'atelier': {
            const hasEss = ([1, 2, 3, 4, 5, 6] as DieValue[]).some((d) => player.essences[d] > 0);
            if (hasEss) {
              state.pendingBonuses.push(
                makePending(state, { kind: 'FREE_SELL_ESSENCE', source: 'Ательє' }),
              );
            }
            break;
          }
          case 'portal':
            if (hasAnyLegalPlacementFromReserve(state, player, ['hall'])) {
              state.pendingBonuses.push(
                makePending(state, {
                  kind: 'FREE_PLACE_FROM_RESERVE',
                  allowedZones: ['hall'],
                  source: 'Портал',
                }),
              );
            }
            break;
          case 'dome':
            if (
              hasAnyLegalPlacementFromReserve(state, player, [
                'observatory',
                'workshop',
                'knowledge',
              ])
            ) {
              state.pendingBonuses.push(
                makePending(state, {
                  kind: 'FREE_PLACE_FROM_RESERVE',
                  allowedZones: ['observatory', 'workshop', 'knowledge'],
                  source: 'Купол',
                }),
              );
            }
            break;
          case 'terrace':
            if (hasAnyLegalPlacementFromReserve(state, player, ['pool', 'greenhouse'])) {
              state.pendingBonuses.push(
                makePending(state, {
                  kind: 'FREE_PLACE_FROM_RESERVE',
                  allowedZones: ['pool', 'greenhouse'],
                  source: 'Тераса',
                }),
              );
            }
            break;
          case 'lunaTower':
            if (hasAnyLegalPlacementFromReserve(state, player)) {
              state.pendingBonuses.push(
                makePending(state, {
                  kind: 'FREE_PLACE_FROM_RESERVE',
                  allowedZones: ZONE_LIST,
                  source: 'Вежа Луни',
                }),
              );
            }
            break;
          case 'lighthouse':
            player.vp += 4;
            player.scoreCategories.lighthouse += 4;
            totalDeltaVp += 4;
            shiftLuna(state, activePid, 1);
            notes.push('+4 VP, Луна +1');
            break;
        }
      } else if (tile.zone === 'knowledge' && tile.knowledgeId) {
        if (!player.knowledgeIds.includes(tile.knowledgeId)) {
          player.knowledgeIds.push(tile.knowledgeId);
        }
        notes.push(tile.knowledgeId);
      }

      // Region closure check
      const nowClosed = regionHexes.every((h) => Boolean(player.placedTiles[h.id]));
      if (nowClosed && !player.closedRegions.includes(hex.regionId)) {
        player.closedRegions.push(hex.regionId);
        player.closedThisPhase += 1;
        const sizePts = getRegionClosePoints(regionHexes.length);
        const earlyPts = getEarlyPhaseBonus(state.phase, state.settings.phasesCount);
        const focusPts = state.lunaFocusZone === hex.zone ? 3 : 0;

        player.scoreCategories.regions += sizePts;
        player.scoreCategories.earlyBonus += earlyPts;
        player.scoreCategories.lunaFocus += focusPts;
        const closedTotal = sizePts + earlyPts + focusPts;
        player.vp += closedTotal;
        totalDeltaVp += closedTotal;
        notes.push(
          `регіон закрито (+${sizePts}+${earlyPts}${focusPts ? `+${focusPts} Луна` : ''})`,
        );
      }

      // Full color completion check
      if (previewCheck.willCompleteColor && isZoneFullyCompleted(mapDef, player.placedTiles, hex.zone)) {
        if (state.colorFirstClaimed[hex.zone] === undefined) {
          state.colorFirstClaimed[hex.zone] = activePid;
          player.vp += 5;
          player.scoreCategories.colorBonuses += 5;
          totalDeltaVp += 5;
          shiftLuna(state, activePid, 2);
          notes.push(`весь колір першим (+5, Луна +2)`);
        } else if (state.colorSecondClaimed[hex.zone] === undefined && state.colorFirstClaimed[hex.zone] !== activePid) {
          state.colorSecondClaimed[hex.zone] = activePid;
          player.vp += 2;
          player.scoreCategories.colorBonuses += 2;
          totalDeltaVp += 2;
          notes.push(`весь колір (+2)`);
        }
      }

      makeLog(
        state,
        activePid,
        `Побудував ${describeTile(tile).title} на (${hex.dieValue})${notes.length ? ` · ${notes.join(', ')}` : ''}`,
        totalDeltaVp > 0 ? totalDeltaVp : undefined,
      );
      return state;
    }

    case 'SELL_ESSENCES': {
      if ((player.essences[action.essenceType] ?? 0) <= 0) return inputState;

      const consumed = consumeDieOrBonus(state, player, action.dieId, action.useFreeBonusId);
      if (!consumed.ok) return inputState;

      if (!consumed.isFreeBonus && consumed.dieValue !== null) {
        const expected = shiftDieValue(consumed.dieValue, action.dustDelta);
        if (expected !== action.essenceType) return inputState;
        const cost = getMinDustCost(player, consumed.dieValue, action.essenceType, 'sell');
        if (cost > player.dust) return inputState;
        player.dust -= cost;
      }

      handleSellEssence(state, player, action.essenceType);
      return state;
    }

    case 'GATHER_DUST': {
      const consumed = consumeDieOrBonus(state, player, action.dieId, action.useFreeBonusId);
      if (!consumed.ok) return inputState;

      const dustGain = hasKnowledge(player, 'K14') ? 4 : 2;
      player.dust += dustGain;
      const coinGain = hasKnowledge(player, 'K13') ? 1 : 0;
      player.coins += coinGain;
      makeLog(
        state,
        activePid,
        `Зібрав +${dustGain} Зоряного пилу${coinGain ? ' та +1 монету' : ''}.`,
      );
      return state;
    }

    case 'PICK_POOL_SECTORS': {
      const bIdx = state.pendingBonuses.findIndex(
        (b) => b.id === action.bonusId && b.kind === 'PICK_POOL_SECTOR',
      );
      if (bIdx === -1) return inputState;
      const bonus = state.pendingBonuses[bIdx];
      const maxSectors = bonus.maxAdjacent ?? 1;
      const uniqueSectors = [...new Set(action.sectors)].slice(0, maxSectors);
      if (uniqueSectors.length === 0) return inputState;

      if (uniqueSectors.length === 2) {
        const [a, b] = uniqueSectors;
        const dist = Math.min(Math.abs(a - b), 6 - Math.abs(a - b));
        if (dist !== 1) return inputState;
      }

      let taken = 0;
      for (const s of uniqueSectors) {
        const list = state.market[s].essences;
        for (const e of list) {
          player.essences[e] = (player.essences[e] ?? 0) + 1;
          taken++;
        }
        state.market[s].essences = [];
      }
      state.pendingBonuses.splice(bIdx, 1);
      makeLog(
        state,
        activePid,
        `Озеро Снів: забрав ${taken} Есенцій із сектор${uniqueSectors.length > 1 ? 'ів' : 'у'} ${uniqueSectors.join(', ')}.`,
      );
      return state;
    }

    case 'SKIP_PENDING_BONUS': {
      const bIdx = state.pendingBonuses.findIndex((b) => b.id === action.bonusId);
      if (bIdx === -1) return inputState;
      state.pendingBonuses.splice(bIdx, 1);
      return state;
    }

    case 'END_TURN': {
      advanceTurn(state);
      return state;
    }

    default:
      return inputState;
  }
}

export function canEndTurn(state: GameState): boolean {
  if (state.status === 'finished') return false;
  if (state.pendingBonuses.length > 0) return false;
  const active = state.players[state.turnOrder[state.activePlayerIndex]];
  if (state.settings.diceMode === 'astrolabe') {
    // Player ends turn after using 1 die from shared pool (or if pool is empty)
    const usedCount = state.astrolabeDice.filter((d) => d.used).length;
    return usedCount > 0 || state.astrolabeDice.every((d) => d.used);
  }
  return active.dice.every((d) => d.used);
}
