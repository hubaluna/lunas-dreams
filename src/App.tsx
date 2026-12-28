import { useEffect, useMemo } from 'react';
import { soundEngine } from './audio/soundEngine';
import { CELESTIAL_BG_URL } from './components/art/ArtIcons';
import { ActionDock } from './components/hud/ActionDock';
import {
  FinalScoreModal,
  LogModal,
  PassTurnBanner,
  ReplaceReserveModal,
  TileInspectorModal,
} from './components/hud/Modals';
import { TopHeader } from './components/hud/TopHeader';
import { RulesModal } from './components/guide/RulesModal';
import { HexBoardSVG } from './components/board/HexBoardSVG';
import { LobbyScreen } from './components/lobby/LobbyScreen';
import { SharedTable } from './components/table/SharedTable';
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
    setConfirmHexId,
    dispatch,
    inspectTile,
    setViewMode,
  } = useGameStore();

  const activePid = game ? game.turnOrder[game.activePlayerIndex] : 0;
  const opponentPid: 0 | 1 = activePid === 0 ? 1 : 0;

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

  // Compute legal target hexes for active player when a Reserve tile is selected
  const legalHexMap = useMemo(() => {
    const map = new Map<string, { preview: ActionPreview; dustCost: number; neededValue: number }>();
    if (!game || selectedReserveSlot === null) return map;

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
  }, [game, activePid, selectedReserveSlot, selectedDieId, astrolabeDieUsedThisTurn]);

  const handleActiveBoardHexClick = (hex: MapHexTemplate, placed: Tile | undefined) => {
    if (!game) return;
    if (placed) {
      inspectTile(placed);
      return;
    }

    const legal = legalHexMap.get(hex.id);
    if (!legal || selectedReserveSlot === null) return;

    // 2-tap confirmation on touchscreens to prevent accidental placement (1st tap highlights & shows confirm, 2nd places)
    if (confirmHexId !== hex.id) {
      setConfirmHexId(hex.id);
      return;
    }

    const player = game.players[activePid];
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

      {/* Confirm Placement Floating Pill */}
      {confirmHexId && confirmInfo && (
        <div className="fixed bottom-28 sm:bottom-24 inset-x-0 z-40 flex justify-center px-3 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-3 px-4 py-2 rounded-2xl bg-[#182230]/96 border border-[#FFF3C4] shadow-[0_8px_32px_rgba(0,0,0,0.7)]">
            <div className="text-xs text-[#EFE7D8]">
              <strong className="text-[#ECD29B]">
                +{confirmInfo.preview.totalPoints} VP
              </strong>
              {confirmInfo.dustCost > 0 && (
                <span className="text-[#DFC9EE]"> · -{confirmInfo.dustCost}✦ пилу</span>
              )}
              {confirmInfo.preview.extraNotes.length > 0 && (
                <span className="text-[#A8B3C0] hidden sm:inline">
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
              className="px-3 py-1 rounded-lg bg-[#D4AF6A] text-[#0B1017] text-xs font-bold cursor-pointer"
            >
              Побудувати
            </button>
            <button
              onClick={() => setConfirmHexId(null)}
              className="px-2 py-1 rounded-lg border border-[#9FA8B3]/40 text-[#CBD3DD] text-xs cursor-pointer"
            >
              Ні
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area — adapts cleanly to ViewMode */}
      <main className="flex-1 max-w-[1680px] w-full mx-auto px-2 sm:px-3.5 py-2.5 flex flex-col">
        {viewMode === 'overview' && (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
            {/* Player 0 Board (Left 4 cols on landscape) */}
            <div className="lg:col-span-4 flex flex-col">
              <HexBoardSVG
                player={game.players[0]}
                isActive={activePid === 0}
                compact
                legalHexMap={activePid === 0 ? legalHexMap : undefined}
                confirmHexId={activePid === 0 ? confirmHexId : null}
                onHexClick={
                  activePid === 0
                    ? handleActiveBoardHexClick
                    : (_h, placed) => placed && inspectTile(placed)
                }
              />
            </div>

            {/* Shared Table (Center 4 cols on landscape) */}
            <div className="lg:col-span-4 flex flex-col min-h-[420px]">
              <SharedTable game={game} />
            </div>

            {/* Player 1 Board (Right 4 cols on landscape) */}
            <div className="lg:col-span-4 flex flex-col">
              <HexBoardSVG
                player={game.players[1]}
                isActive={activePid === 1}
                compact
                legalHexMap={activePid === 1 ? legalHexMap : undefined}
                confirmHexId={activePid === 1 ? confirmHexId : null}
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
              onHexClick={handleActiveBoardHexClick}
            />
            {selectedReserveSlot === null && (
              <div className="text-center text-xs text-[#9FA8B3]">
                Оберіть плитку в <strong>Резерві</strong> знизу для будівництва або перейдіть на{' '}
                <button
                  onClick={() => setViewMode('table')}
                  className="text-[#ECD29B] underline cursor-pointer"
                >
                  Загальний стіл
                </button>
                , щоб взяти нову.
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
      <FinalScoreModal game={game} />
    </div>
  );
}

export default App;
