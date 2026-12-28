import React from 'react';
import { ArrowRight, Sparkles, Undo2 } from 'lucide-react';
import { ZONE_LIST, ZONES } from '../../engine/catalog';
import { getLegalSellEssences } from '../../engine/legalMoves';
import type { DieValue, GameState } from '../../engine/types';
import { useGameStore } from '../../store/useGameStore';
import { DieFaceSVG, EssenceGemSVG, HexTileButton, ZoneIconSVG } from '../art/ArtIcons';

export const ActionDock: React.FC<{ game: GameState }> = ({ game }) => {
  const {
    selectedDieId,
    selectedReserveSlot,
    turnHistory,
    astrolabeDieUsedThisTurn,
    viewMode,
    selectDie,
    selectReserveSlot,
    setViewMode,
    dispatch,
    undoStep,
    inspectTile,
    openRules,
  } = useGameStore();

  const activePid = game.turnOrder[game.activePlayerIndex];
  const player = game.players[activePid];

  const isAstrolabe = game.settings.diceMode === 'astrolabe';
  const dieList = isAstrolabe ? game.astrolabeDice : player.dice;
  const selectedDie =
    !astrolabeDieUsedThisTurn && selectedDieId
      ? dieList.find((d) => d.id === selectedDieId && !d.used) ?? null
      : null;

  const freeAnyBonus = game.pendingBonuses.find((b) => b.kind === 'FREE_ANY_ACTION');
  const freePlaceBonus = game.pendingBonuses.find((b) => b.kind === 'FREE_PLACE_FROM_RESERVE');
  const freeSellBonus = game.pendingBonuses.find((b) => b.kind === 'FREE_SELL_ESSENCE');
  const poolBonus = game.pendingBonuses.find((b) => b.kind === 'PICK_POOL_SECTOR');
  const lunaFreeBonus = game.pendingBonuses.find((b) => b.kind === 'LUNA_FREE_DRAFT');
  const topBonus = game.pendingBonuses[0] ?? null;

  const sellableList = freeSellBonus
    ? getLegalSellEssences(player, null, true)
    : freeAnyBonus
      ? getLegalSellEssences(player, null, true)
      : selectedDie
        ? getLegalSellEssences(player, selectedDie.value, false)
        : [];

  const allDiceDone = isAstrolabe
    ? astrolabeDieUsedThisTurn || game.astrolabeDice.every((d) => d.used)
    : player.dice.every((d) => d.used);

  const canEnd = allDiceDone && game.pendingBonuses.length === 0;

  return (
    <div className="sticky bottom-0 z-30">
      {/* Compact 6-jewel legend strip right above dock matching approved mockup */}
      <div className="flex justify-center pb-1 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-1.5 px-3 py-1 rounded-t-xl bg-[#090E16]/94 border-t border-x border-[#D4AF6A]/48 shadow-[0_-4px_16px_rgba(0,0,0,0.48)]">
          {ZONE_LIST.map((z) => {
            const zm = ZONES[z];
            const isFocus = game.lunaFocusZone === z;
            return (
              <button
                key={z}
                onClick={() => openRules('zones')}
                title={`${zm.name}: ${zm.shortRule}${isFocus ? ' (Погляд Луни +3!)' : ''}`}
                className={`relative w-7 h-7 p-[1.5px] hex-tile-clip flex items-center justify-center transition cursor-pointer hover:scale-110 ${
                  isFocus ? 'bg-[#FFE8A3] shadow-[0_0_10px_#FFE8A3]' : 'bg-[#B99652]'
                }`}
              >
                <div
                  className="w-full h-full hex-tile-clip flex items-center justify-center"
                  style={{
                    background: `radial-gradient(circle at 38% 30%, ${zm.fill}, ${zm.fillDark})`,
                  }}
                >
                  <ZoneIconSVG zone={z} className="w-3.5 h-3.5" color={zm.border} />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main astrolabe brass dock */}
      <div className="astrolabe-dock">
        <div className="max-w-[1680px] mx-auto px-2.5 sm:px-4 py-2 space-y-2">
          {/* Pending Bonus Banner */}
          {topBonus && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#382C13] via-[#262015] to-[#382C13] border border-[#ECD29B]/75">
              <div className="flex items-center gap-2 text-xs text-[#FFF3C4]">
                <Sparkles className="w-4 h-4 text-[#ECD29B] shrink-0" />
                <span>
                  <strong>Бонус ({topBonus.source}):</strong>{' '}
                  {topBonus.kind === 'FREE_ANY_ACTION' &&
                    'вільна дія 1–6 (візьми плитку, побудуй, продай або +2 пилу)'}
                  {topBonus.kind === 'FREE_PLACE_FROM_RESERVE' &&
                    'оберіть плитку з Резерву для безкоштовного будівництва'}
                  {topBonus.kind === 'FREE_SELL_ESSENCE' &&
                    'оберіть Есенцію для безкоштовного продажу'}
                  {topBonus.kind === 'PICK_POOL_SECTOR' &&
                    'на Загальному столі оберіть сектор із Есенціями'}
                  {topBonus.kind === 'LUNA_FREE_DRAFT' &&
                    'на Загальному столі візьміть 1 плитку безкоштовно'}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {(poolBonus || lunaFreeBonus) && viewMode !== 'table' && viewMode !== 'overview' && (
                  <button
                    onClick={() => setViewMode('table')}
                    className="px-2.5 py-1 rounded-lg bg-[#D4AF6A] text-[#0B1017] text-[11px] font-bold cursor-pointer"
                  >
                    До столу
                  </button>
                )}
                {freePlaceBonus && viewMode === 'table' && (
                  <button
                    onClick={() => setViewMode('myBoard')}
                    className="px-2.5 py-1 rounded-lg bg-[#D4AF6A] text-[#0B1017] text-[11px] font-bold cursor-pointer"
                  >
                    На карту
                  </button>
                )}
                <button
                  onClick={() => dispatch({ type: 'SKIP_PENDING_BONUS', bonusId: topBonus.id })}
                  className="px-2 py-1 rounded-lg border border-[#9FA8B3]/50 text-[#CBD3DD] text-[11px] cursor-pointer"
                >
                  Пропустити
                </button>
              </div>
            </div>
          )}

          {/* Sculpted Dice + True Hex Reserve Tiles + Actions */}
          <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-2">
            {/* Left: Sculpted 3D Ivory Dice */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              {dieList.map((d) => (
                <button
                  key={d.id}
                  onClick={() => !d.used && !astrolabeDieUsedThisTurn && selectDie(d.id)}
                  disabled={d.used || astrolabeDieUsedThisTurn}
                  className="cursor-pointer disabled:cursor-default"
                  title={d.isEclipse ? 'Кубик Затьмарення' : `Кубик ${d.value}`}
                >
                  <DieFaceSVG
                    value={d.value}
                    size={46}
                    used={d.used}
                    isEclipse={d.isEclipse}
                    selected={selectedDie?.id === d.id}
                  />
                </button>
              ))}
              <div className="flex flex-col gap-0.5 pl-1.5 border-l border-[#D4AF6A]/25 text-[11px] font-semibold">
                <span className="text-[#E3CEF2]" title="Зоряний пил">
                  ✦ {player.dust}
                </span>
                <span className="text-[#F4DCA1]" title="Місячні монети">
                  ● {player.coins}
                </span>
              </div>
            </div>

            {/* Center: 3 True Hexagonal Reserve Tiles */}
            <div className="flex items-center gap-2 sm:gap-2.5">
              {player.reserve.map((tile, slotIdx) => {
                if (!tile) {
                  return (
                    <div
                      key={slotIdx}
                      className="w-[54px] h-[58px] p-[1.5px] hex-tile-clip bg-[#D4AF6A]/20 flex items-center justify-center"
                    >
                      <div className="w-full h-full hex-tile-clip bg-[#0E1520] flex items-center justify-center text-[10px] text-[#556171]">
                        {slotIdx + 1}
                      </div>
                    </div>
                  );
                }
                const isSelected = selectedReserveSlot === slotIdx;
                const isBonusTarget = Boolean(
                  freePlaceBonus &&
                    (!freePlaceBonus.allowedZones ||
                      freePlaceBonus.allowedZones.includes(tile.zone)),
                );
                return (
                  <HexTileButton
                    key={slotIdx}
                    tile={tile}
                    size="sm"
                    selected={isSelected}
                    highlighted={isBonusTarget}
                    onClick={() => selectReserveSlot(slotIdx)}
                    onInspect={(e) => {
                      e.stopPropagation();
                      inspectTile(tile);
                    }}
                    title="Оберіть, щоб побудувати на своїй карті"
                  />
                );
              })}
            </div>

            {/* Right: Essences, +2 Dust, Undo, End Turn */}
            <div className="flex flex-wrap items-center gap-1.5 ml-auto">
              {([1, 2, 3, 4, 5, 6] as DieValue[]).map((et) => {
                const cnt = player.essences[et] ?? 0;
                if (cnt === 0) return null;
                const sellOption = sellableList.find((s) => s.essenceType === et);
                return (
                  <button
                    key={et}
                    disabled={!sellOption}
                    onClick={() => {
                      if (!sellOption) return;
                      if (freeSellBonus) {
                        dispatch({
                          type: 'SELL_ESSENCES',
                          dieId: '',
                          essenceType: et,
                          dustDelta: 0,
                          useFreeBonusId: freeSellBonus.id,
                        });
                      } else if (freeAnyBonus) {
                        dispatch({
                          type: 'SELL_ESSENCES',
                          dieId: '',
                          essenceType: et,
                          dustDelta: 0,
                          useFreeBonusId: freeAnyBonus.id,
                        });
                      } else if (selectedDie) {
                        const delta = ((et - selectedDie.value + 9) % 6) - 3;
                        dispatch({
                          type: 'SELL_ESSENCES',
                          dieId: selectedDie.id,
                          essenceType: et,
                          dustDelta: delta,
                        });
                      }
                    }}
                    className={`flex items-center gap-0.5 px-1.5 py-1 rounded-full border text-[11px] font-semibold transition ${
                      sellOption
                        ? 'bg-[#164261]/75 border-[#F4DCA1] text-[#FFF3C4] cursor-pointer hover:scale-105'
                        : 'bg-[#0E1520] border-[#D4AF6A]/20 text-[#9FA8B3]'
                    }`}
                  >
                    <EssenceGemSVG value={et} size={16} />
                    <span>×{cnt}</span>
                  </button>
                );
              })}

              <button
                onClick={() => {
                  if (freeAnyBonus) {
                    dispatch({ type: 'GATHER_DUST', dieId: '', useFreeBonusId: freeAnyBonus.id });
                  } else if (selectedDie) {
                    dispatch({ type: 'GATHER_DUST', dieId: selectedDie.id });
                  }
                }}
                disabled={!selectedDie && !freeAnyBonus}
                className="px-2.5 py-1.5 rounded-lg border border-[#B489CE]/55 bg-[#2A1D35]/90 hover:bg-[#3A2848] text-[#E9D7F6] text-[11px] font-semibold disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition"
              >
                +2✦
              </button>

              <button
                onClick={undoStep}
                disabled={turnHistory.length === 0}
                className="p-1.5 rounded-lg border border-[#D4AF6A]/30 bg-[#101722] hover:bg-[#1E2A3A] text-[#CBD3DD] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition"
                title="Скасувати (Undo)"
              >
                <Undo2 className="w-4 h-4" />
              </button>

              <button
                onClick={() => dispatch({ type: 'END_TURN' })}
                disabled={!canEnd}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  canEnd
                    ? 'bg-gradient-to-r from-[#E7C982] to-[#B68D44] text-[#0B1017] shadow-[0_0_16px_rgba(212,175,106,0.52)] cursor-pointer animate-gold-pulse'
                    : 'bg-[#121A24] border border-[#D4AF6A]/20 text-[#687382] cursor-not-allowed'
                }`}
              >
                <span>Хід</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
