import { useEffect, useMemo } from 'react';
import { soundEngine } from './audio/soundEngine';
import { CELESTIAL_BG_URL } from './components/art/ArtIcons';
import { ActionDock } from './components/hud/ActionDock';
import {
  FinalScoreModal,
  LogModal,
  PassTurnBanner,
  PhaseSummaryModal,
  ReplaceReserveModal,
  RewardToast,
  TileInspectorModal,
} from './components/hud/Modals';
import { findMarketSectorsForZone } from './components/hud/TurnCoachBar';
import { TopHeader } from './components/hud/TopHeader';
import { RulesModal } from './components/guide/RulesModal';
import { HexBoardSVG } from './components/board/HexBoardSVG';
import { LobbyScreen } from './components/lobby/LobbyScreen';
import { SharedTable } from './components/table/SharedTable';
import { chooseNextAiAction } from './engine/ai';
import { ZONES } from './engine/catalog';
import { getLegalPlacementsWithCurrentDust } from './engine/legalMoves';
import type { ActionPreview, MapHexTemplate, Tile } from './engine/types';
import { useGameStore } from './store/useGameStore';

export function App() {
  const {
    screen,
    game,
    viewMode,
    selectedDieId,
    selectedReserveSlot,
    confirmHexId,
    astrolabeDieUsedThisTurn,
    phaseSummary,
    setConfirmHexId,
    setCoachHint,
    setAiThinking,
    dispatch,
    inspectTile,
    inspectKnowledgeById,
    selectReserveSlot,
    setViewMode,
  } = useGameStore();

  const activePid = game ? game.turnOrder[game.activePlayerIndex] : 0;
  const opponentPid: 0 | 1 = activePid === 0 ? 1 : 0;
  const aiDifficulty = game?.settings.aiDifficulty ?? 'none';
  const isAiTurn = Boolean(
    screen === 'game' &&
      game &&
      game.status === 'playing' &&
      aiDifficulty !== 'none' &&
      activePid === 1 &&
      !phaseSummary,
  );

  // Inject runtime background image URL & unlock Web Audio on first user gesture
  useEffect(() => {
    document.documentElement.style.setProperty(
      '--bg-celestial-img',
      `url("${CELESTIAL_BG_URL}")`,
    );
    const unlockOnce = () => {
      soundEngine.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    return () => window.removeEventListener('pointerdown', unlockOnce);
  }, []);

  // Smart Solo AI opponent ("Архіваріус Луни") auto-step loop
  useEffect(() => {
    if (!isAiTurn || !game || aiDifficulty === 'none') {
      setAiThinking(false);
      return;
    }

    setAiThinking(true);
    const timer = window.setTimeout(() => {
      const latest = useGameStore.getState();
      if (
        !latest.game ||
        latest.game.status !== 'playing' ||
        latest.game.turnOrder[latest.game.activePlayerIndex] !== 1 ||
        latest.phaseSummary
      ) {
        latest.setAiThinking(false);
        return;
      }
      const act = chooseNextAiAction(
        latest.game,
        aiDifficulty,
        latest.astrolabeDieUsedThisTurn,
      );
      latest.dispatch(act);
    }, 680);

    return () => window.clearTimeout(timer);
  }, [
    isAiTurn,
    game,
    aiDifficulty,
    astrolabeDieUsedThisTurn,
    phaseSummary,
    setAiThinking,
  ]);

  // Compute legal target hexes for active player when a Reserve tile is selected
  const legalHexMap = useMemo(() => {
    const map = new Map<string, { preview: ActionPreview; dustCost: number; neededValue: number }>();
    if (!game || selectedReserveSlot === null || isAiTurn) return map;

    const player = game.players[activePid];
    const tile = player.reserve[selectedReserveSlot];
    if (!tile) return map;

    const freePlaceBonus = game.pendingBonuses.find((b) => b.kind === 'FREE_PLACE_FROM_RESERVE');
    const freeAnyBonus = game.pendingBonuses.find((b) => b.kind === 'FREE_ANY_ACTION');

    if (freePlaceBonus) {
      const list = getLegalPlacementsWithCurrentDust(
        game,
        player,
        tile,
        null,
        true,
        freePlaceBonus.allowedZones,
      );
      for (const lp of list) {
        map.set(lp.hexId, { preview: lp.preview, dustCost: 0, neededValue: lp.neededValue });
      }
      return map;
    }

    if (freeAnyBonus) {
      const list = getLegalPlacementsWithCurrentDust(game, player, tile, null, true);
      for (const lp of list) {
        map.set(lp.hexId, { preview: lp.preview, dustCost: 0, neededValue: lp.neededValue });
      }
      return map;
    }

    if (astrolabeDieUsedThisTurn || !selectedDieId) return map;
    const dieList = game.settings.diceMode === 'astrolabe' ? game.astrolabeDice : player.dice;
    const die = dieList.find((d) => d.id === selectedDieId && !d.used);
    if (!die) return map;

    const list = getLegalPlacementsWithCurrentDust(game, player, tile, die.value, false);
    for (const lp of list) {
      map.set(lp.hexId, {
        preview: lp.preview,
        dustCost: lp.dustCost,
        neededValue: lp.neededValue,
      });
    }
    return map;
  }, [game, activePid, selectedReserveSlot, selectedDieId, astrolabeDieUsedThisTurn, isAiTurn]);

  const handleActiveBoardHexClick = (hex: MapHexTemplate, placed: Tile | undefined) => {
    if (!game) return;
    if (placed) {
      inspectTile(placed);
      return;
    }
    if (isAiTurn) return;

    const player = game.players[activePid];
    const legal = legalHexMap.get(hex.id);

    // Smart 1-Tap Hex Auto-Match: if player taps an empty hex without a matching Reserve tile selected
    if (!legal) {
      const matchingSlot = player.reserve.findIndex((t) => t && t.zone === hex.zone);
      if (matchingSlot !== -1 && matchingSlot !== selectedReserveSlot) {
        selectReserveSlot(matchingSlot, true);
        setCoachHint(
          `Автовибір плитки «${ZONES[hex.zone].name}» із Резерву #${matchingSlot + 1}. Тепер оберіть підсвічений гекс!`,
        );
        return;
      }
      const marketSectors = findMarketSectorsForZone(game, hex.zone);
      setCoachHint(
        marketSectors.length > 0
          ? `У Резерві немає «${ZONES[hex.zone].name}». Візьміть її на Загальному столі (сектори: ${marketSectors.join(', ')}).`
          : `Щоб побудувати тут «${ZONES[hex.zone].name} (${hex.dieValue})», спершу візьміть таку плитку на ринку.`,
      );
      return;
    }

    if (selectedReserveSlot === null) return;

    // 2-tap confirmation on touchscreens to prevent accidental placement
    if (confirmHexId !== hex.id) {
      setConfirmHexId(hex.id);
      return;
    }

    const freePlaceBonus = game.pendingBonuses.find((b) => b.kind === 'FREE_PLACE_FROM_RESERVE');
    const freeAnyBonus = game.pendingBonuses.find((b) => b.kind === 'FREE_ANY_ACTION');

    if (freePlaceBonus) {
      dispatch({
        type: 'PLACE_TILE',
        dieId: '',
        reserveSlot: selectedReserveSlot,
        hexId: hex.id,
        dustDelta: 0,
        useFreeBonusId: freePlaceBonus.id,
      });
      return;
    }
    if (freeAnyBonus) {
      dispatch({
        type: 'PLACE_TILE',
        dieId: '',
        reserveSlot: selectedReserveSlot,
        hexId: hex.id,
        dustDelta: 0,
        useFreeBonusId: freeAnyBonus.id,
      });
      return;
    }

    const dieList = game.settings.diceMode === 'astrolabe' ? game.astrolabeDice : player.dice;
    const die = dieList.find((d) => d.id === selectedDieId && !d.used);
    if (!die) return;

    const delta = ((legal.neededValue - die.value + 9) % 6) - 3;
    dispatch({
      type: 'PLACE_TILE',
      dieId: die.id,
      reserveSlot: selectedReserveSlot,
      hexId: hex.id,
      dustDelta: delta,
    });
  };

  if (screen === 'lobby' || !game) {
    return (
      <>
        <LobbyScreen />
        <RulesModal />
      </>
    );
  }

  const activePlayer = game.players[activePid];
  const opponentPlayer = game.players[opponentPid];
  const confirmInfo = confirmHexId ? legalHexMap.get(confirmHexId) : undefined;

  return (
    <div className="min-h-screen flex flex-col celestial-bg">
      <TopHeader game={game} />
      <PassTurnBanner />
      <RewardToast />

      {/* Confirm Placement Floating Pill */}
      {confirmHexId && confirmInfo && (
        <div className="fixed bottom-32 sm:bottom-28 inset-x-0 z-40 flex justify-center px-3 pointer-events-none">
          <div className="pointer-events-auto plaque-panel art-gold-frame flex items-center gap-3 px-4 py-2 rounded-2xl">
            <div className="text-xs text-[#F5EDDF]">
              <strong className="text-[#F7E3A8]">+{confirmInfo.preview.totalPoints} VP</strong>
              {confirmInfo.dustCost > 0 && (
                <span className="text-[#EAD7F7]"> · -{confirmInfo.dustCost}✦ пилу</span>
              )}
              {confirmInfo.preview.extraNotes.length > 0 && (
                <span className="text-[#A4AEB9] hidden sm:inline">
                  {' '}
                  · {confirmInfo.preview.extraNotes[0]}
                </span>
              )}
            </div>
            <button
              onClick={() => {
                const fakeHex = { id: confirmHexId } as MapHexTemplate;
                handleActiveBoardHexClick(fakeHex, undefined);
              }}
              className="brass-button px-3 py-1 rounded-lg text-xs font-bold cursor-pointer"
            >
              Побудувати
            </button>
            <button
              onClick={() => setConfirmHexId(null)}
              className="obsidian-button px-2.5 py-1 rounded-lg text-[#CBD3DD] text-xs cursor-pointer"
            >
              Ні
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-[1680px] w-full mx-auto px-2 sm:px-3.5 py-2.5 flex flex-col">
        {viewMode === 'overview' && (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
            <div className="lg:col-span-4 flex flex-col">
              <HexBoardSVG
                player={game.players[0]}
                isActive={activePid === 0}
                compact
                legalHexMap={activePid === 0 ? legalHexMap : undefined}
                confirmHexId={activePid === 0 ? confirmHexId : null}
                onInspectKnowledge={inspectKnowledgeById}
                onHexClick={
                  activePid === 0
                    ? handleActiveBoardHexClick
                    : (_h, placed) => placed && inspectTile(placed)
                }
              />
            </div>

            <div className="lg:col-span-4 flex flex-col min-h-[420px]">
              <SharedTable game={game} />
            </div>

            <div className="lg:col-span-4 flex flex-col">
              <HexBoardSVG
                player={game.players[1]}
                isActive={activePid === 1}
                compact
                legalHexMap={activePid === 1 ? legalHexMap : undefined}
                confirmHexId={activePid === 1 ? confirmHexId : null}
                onInspectKnowledge={inspectKnowledgeById}
                onHexClick={
                  activePid === 1
                    ? handleActiveBoardHexClick
                    : (_h, placed) => placed && inspectTile(placed)
                }
              />
            </div>
          </div>
        )}

        {viewMode === 'table' && (
          <div className="flex-1 max-w-5xl w-full mx-auto flex flex-col">
            <SharedTable game={game} expanded />
          </div>
        )}

        {viewMode === 'myBoard' && (
          <div className="flex-1 max-w-3xl w-full mx-auto flex flex-col gap-2">
            <HexBoardSVG
              player={activePlayer}
              isActive
              legalHexMap={legalHexMap}
              confirmHexId={confirmHexId}
              onInspectKnowledge={inspectKnowledgeById}
              onHexClick={handleActiveBoardHexClick}
            />
            {selectedReserveSlot === null && !isAiTurn && (
              <div className="text-center text-xs text-[#9FA8B3]">
                Натисніть на <strong>порожній гекс</strong> (автовибір) або плитку в{' '}
                <strong>Резерві</strong> знизу, чи перейдіть на{' '}
                <button
                  onClick={() => setViewMode('table')}
                  className="text-[#F4DCA1] underline cursor-pointer"
                >
                  Загальний стіл
                </button>
                .
              </div>
            )}
          </div>
        )}

        {viewMode === 'opponentBoard' && (
          <div className="flex-1 max-w-3xl w-full mx-auto flex flex-col gap-2">
            <HexBoardSVG
              player={opponentPlayer}
              isActive={false}
              title={`Суперник · ${opponentPlayer.name}`}
              onInspectKnowledge={inspectKnowledgeById}
              onHexClick={(_h, placed) => placed && inspectTile(placed)}
            />
          </div>
        )}
      </main>

      <ActionDock game={game} />

      {/* Modals */}
      <RulesModal />
      <TileInspectorModal />
      <ReplaceReserveModal game={game} />
      <LogModal game={game} />
      <PhaseSummaryModal game={game} />
      <FinalScoreModal game={game} />
    </div>
  );
}

export default App;
