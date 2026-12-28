import React from 'react';
import { ArrowRight, Coins, Info, Sparkles, Undo2 } from 'lucide-react';
import { ZONES } from '../../engine/catalog';
import { getLegalSellEssences } from '../../engine/legalMoves';
import type { DieValue, GameState } from '../../engine/types';
import { useGameStore } from '../../store/useGameStore';
import { DieFaceSVG, EssenceGemSVG, TileChipContent } from '../art/ArtIcons';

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
    <div className="sticky bottom-0 z-30 border-t border-[#D4AF6A]/35 bg-[#0B1017]/96 backdrop-blur-md shadow-[0_-10px_28px_rgba(0,0,0,0.55)]">
      <div className="max-w-[1680px] mx-auto px-2.5 sm:px-4 py-2 space-y-2">
        {/* Pending Bonus callout banner */}
        {topBonus && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-gradient-to-r from-[#382C13] via-[#262015] to-[#382C13] border border-[#ECD29B]/75">
            <div className="flex items-center gap-2 text-xs text-[#FFF3C4]">
              <Sparkles className="w-4 h-4 text-[#ECD29B] shrink-0" />
              <span>
                <strong>Бонус ({topBonus.source}):</strong>{' '}
                {topBonus.kind === 'FREE_ANY_ACTION' &&
                  'виконай безкоштовну дію будь-якого номіналу (1–6): візьми плитку, побудуй, продай Есенцію або збери пил!'}
                {topBonus.kind === 'FREE_PLACE_FROM_RESERVE' &&
                  'оберіть плитку з Резерву для безкоштовного будівництва на своїй карті!'}
                {topBonus.kind === 'FREE_SELL_ESSENCE' &&
                  'оберіть вид Есенцій для безкоштовного продажу!'}
                {topBonus.kind === 'PICK_POOL_SECTOR' &&
                  'відкрийте Загальний стіл і заберіть Есенції з сектору.'}
                {topBonus.kind === 'LUNA_FREE_DRAFT' &&
                  'відкрийте Загальний стіл і безкоштовно заберіть 1 будь-яку плитку з ринку!'}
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
                className="px-2.5 py-1 rounded-lg border border-[#9FA8B3]/50 text-[#CBD3DD] text-[11px] cursor-pointer hover:bg-white/5"
              >
                Пропустити
              </button>
            </div>
          </div>
        )}

        {/* Main Astrolabe Dock Row */}
        <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-2.5">
          {/* Dice section */}
          <div className="flex items-center gap-2">
            <div className="hidden xl:block text-[10px] uppercase tracking-wider text-[#9FA8B3] leading-tight pr-1">
              <div className="text-[#EFE7D8] font-semibold">
                {player.id === 0 ? '☾' : '◉'} {player.name}
              </div>
              <div>{isAstrolabe ? 'Пул кубиків' : 'Твої кубики'}</div>
            </div>
            <div className="flex items-center gap-1.5">
              {dieList.map((d) => (
                <button
                  key={d.id}
                  onClick={() => !d.used && !astrolabeDieUsedThisTurn && selectDie(d.id)}
                  disabled={d.used || astrolabeDieUsedThisTurn}
                  className="cursor-pointer disabled:cursor-default relative"
                  title={d.isEclipse ? 'Кубик Затьмарення' : `Кубик ${d.value}`}
                >
                  <DieFaceSVG
                    value={d.value}
                    size={42}
                    used={d.used}
                    isEclipse={d.isEclipse}
                    selected={selectedDie?.id === d.id}
                  />
                </button>
              ))}
            </div>

            {/* Resources compact */}
            <div className="flex items-center gap-1.5 pl-1 border-l border-[#D4AF6A]/20">
              <div
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#182230] border border-[#A379BC]/40 text-xs font-semibold text-[#DFC9EE]"
                title="Зоряний пил (змінює кубик на ±1 по колу 6↔1)"
              >
                <span>✦</span>
                <span>{player.dust}</span>
              </div>
              <div
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#182230] border border-[#D4AF6A]/40 text-xs font-semibold text-[#ECD29B]"
                title="Місячні монети (2 = покупка на Затьмареному ринку)"
              >
                <Coins className="w-3.5 h-3.5" />
                <span>{player.coins}</span>
              </div>
            </div>
          </div>

          {/* 3 Reserve Slots */}
          <div className="flex items-center gap-1.5">
            <span className="hidden md:inline text-[10px] uppercase tracking-wider text-[#9FA8B3] mr-0.5">
              Резерв:
            </span>
            {player.reserve.map((tile, slotIdx) => {
              const isSelected = selectedReserveSlot === slotIdx;
              const isAllowedByBonus =
                !freePlaceBonus ||
                !freePlaceBonus.allowedZones ||
                (tile ? freePlaceBonus.allowedZones.includes(tile.zone) : false);

              if (!tile) {
                return (
                  <div
                    key={slotIdx}
                    className="w-[62px] sm:w-[70px] h-[48px] rounded-lg border border-dashed border-[#D4AF6A]/25 bg-[#121A24]/60 flex items-center justify-center text-[10px] text-[#596472]"
                  >
                    #{slotIdx + 1}
                  </div>
                );
              }
              const zm = ZONES[tile.zone];
              return (
                <div key={slotIdx} className="relative">
                  <button
                    onClick={() => selectReserveSlot(slotIdx)}
                    className={`w-[62px] sm:w-[70px] h-[48px] rounded-lg border flex items-center justify-center transition cursor-pointer ${
                      isSelected
                        ? 'scale-105 ring-2 ring-[#FFF3C4] shadow-[0_0_14px_rgba(236,210,155,0.45)]'
                        : isAllowedByBonus && freePlaceBonus
                          ? 'ring-1 ring-[#ECD29B] animate-gold-pulse'
                          : 'hover:brightness-110'
                    }`}
                    style={{
                      background: `linear-gradient(165deg, ${zm.fill}, ${zm.fillDark})`,
                      borderColor: isSelected ? '#FFF3C4' : zm.border,
                    }}
                  >
                    <TileChipContent tile={tile} compact />
                  </button>
                  <button
                    onClick={(ev) => {
                      ev.stopPropagation();
                      inspectTile(tile);
                    }}
                    className="absolute -top-1 -right-1 p-0.5 rounded-full bg-[#0B1017] border border-[#D4AF6A]/50 text-[#D4AF6A] cursor-pointer"
                    title="Деталі"
                  >
                    <Info className="w-2.5 h-2.5" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Essences quick sell + Dust + Undo + End Turn */}
          <div className="flex flex-wrap items-center gap-1.5 ml-auto">
            {/* Owned essences (clickable if sellable with selected die or free bonus) */}
            <div className="flex items-center gap-1 mr-1">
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
                    className={`flex items-center gap-0.5 px-1.5 py-1 rounded-lg border text-[11px] font-semibold transition ${
                      sellOption
                        ? 'bg-[#1D4B6B]/60 border-[#ECD29B] text-[#FFF3C4] cursor-pointer hover:scale-105'
                        : 'bg-[#121A24] border-[#D4AF6A]/20 text-[#9FA8B3] cursor-default'
                    }`}
                    title={
                      sellOption
                        ? `Продати ${cnt}× Есенцію ${et} (+${cnt * 2} VP, пил: ${sellOption.dustCost})`
                        : `Есенція ${et}: ${cnt} шт.`
                    }
                  >
                    <EssenceGemSVG value={et} size={16} />
                    <span>×{cnt}</span>
                  </button>
                );
              })}
            </div>

            {/* Gather Dust button */}
            <button
              onClick={() => {
                if (freeAnyBonus) {
                  dispatch({ type: 'GATHER_DUST', dieId: '', useFreeBonusId: freeAnyBonus.id });
                } else if (selectedDie) {
                  dispatch({ type: 'GATHER_DUST', dieId: selectedDie.id });
                }
              }}
              disabled={!selectedDie && !freeAnyBonus}
              className="px-2.5 py-2 rounded-lg border border-[#A379BC]/55 bg-[#2A1D35] hover:bg-[#3A2848] text-[#E6D4F3] text-xs font-semibold disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition"
              title="Витратити вибраний кубик, щоб отримати +2 Зоряного пилу"
            >
              +2✦ Пил
            </button>

            {/* Undo button */}
            <button
              onClick={undoStep}
              disabled={turnHistory.length === 0}
              className="p-2 rounded-lg border border-[#D4AF6A]/30 bg-[#121A24] hover:bg-[#1E2A3A] text-[#CBD3DD] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition"
              title="Скасувати останню дію цього ходу"
            >
              <Undo2 className="w-4 h-4" />
            </button>

            {/* End Turn button */}
            <button
              onClick={() => dispatch({ type: 'END_TURN' })}
              disabled={!canEnd}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                canEnd
                  ? 'bg-gradient-to-r from-[#D4AF6A] to-[#B68D44] text-[#0B1017] shadow-[0_0_16px_rgba(212,175,106,0.45)] hover:brightness-110 cursor-pointer animate-gold-pulse'
                  : 'bg-[#182230] border border-[#D4AF6A]/20 text-[#6F7B88] cursor-not-allowed'
              }`}
            >
              <span>Завершити хід</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
