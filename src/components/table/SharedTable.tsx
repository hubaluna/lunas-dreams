import React from 'react';
import { motion } from 'framer-motion';
import { Info, Sparkles, Trophy } from 'lucide-react';
import { PHASE_GOAL_DEFS, ZONES } from '../../engine/catalog';
import { getLegalDraftSectors, getMinDustCost } from '../../engine/legalMoves';
import { getMapById } from '../../engine/maps';
import { evaluatePhaseGoalValue, hasKnowledge } from '../../engine/scoring';
import type { DieValue, GameState, Tile } from '../../engine/types';
import { useGameStore } from '../../store/useGameStore';
import { DieFaceSVG, EssenceGemSVG, LunaCatSVG, TileChipContent, ZoneIconSVG } from '../art/ArtIcons';

interface SharedTableProps {
  game: GameState;
  expanded?: boolean;
  onAfterDraftOrSelect?: () => void;
}

const SECTORS: DieValue[] = [1, 2, 3, 4, 5, 6];

export const SharedTable: React.FC<SharedTableProps> = ({ game, expanded = false }) => {
  const {
    selectedDieId,
    selectedPoolSectors,
    astrolabeDieUsedThisTurn,
    dispatch,
    selectDie,
    togglePoolSector,
    openReplacePrompt,
    inspectTile,
  } = useGameStore();

  const activePid = game.turnOrder[game.activePlayerIndex];
  const activePlayer = game.players[activePid];

  const poolBonus = game.pendingBonuses.find((b) => b.kind === 'PICK_POOL_SECTOR');
  const lunaFreeBonus = game.pendingBonuses.find((b) => b.kind === 'LUNA_FREE_DRAFT');
  const freeAnyBonus = game.pendingBonuses.find((b) => b.kind === 'FREE_ANY_ACTION');

  // Selected die metadata
  const dieList = game.settings.diceMode === 'astrolabe' ? game.astrolabeDice : activePlayer.dice;
  const selectedDie =
    !astrolabeDieUsedThisTurn && selectedDieId
      ? dieList.find((d) => d.id === selectedDieId && !d.used) ?? null
      : null;

  const legalDraftMap = new Map<DieValue, number>();
  if (lunaFreeBonus || freeAnyBonus) {
    for (const s of SECTORS) {
      if (game.market[s].tiles.length > 0) legalDraftMap.set(s, 0);
    }
  } else if (selectedDie) {
    const drafts = getLegalDraftSectors(game, activePlayer, selectedDie.value, false);
    for (const d of drafts) legalDraftMap.set(d.sector, d.dustCost);
  }

  const canBuyEclipse = !activePlayer.boughtEclipseThisTurn && activePlayer.coins >= 2;
  const hasK06 = hasKnowledge(activePlayer, 'K06');

  const currentGoal = game.phaseGoals[game.phase - 1];
  const goalDef = PHASE_GOAL_DEFS.find((g) => g.id === currentGoal?.goalId);
  const g0 = currentGoal
    ? evaluatePhaseGoalValue(currentGoal.goalId, game.players[0], getMapById(game.players[0].mapId))
    : 0;
  const g1 = currentGoal
    ? evaluatePhaseGoalValue(currentGoal.goalId, game.players[1], getMapById(game.players[1].mapId))
    : 0;

  const handleDraftClick = (sector: DieValue, tile: Tile) => {
    // 1. Pool bonus ignores tile clicks
    if (poolBonus) return;

    // 2. Luna free draft bonus
    if (lunaFreeBonus) {
      if (activePlayer.reserve.includes(null)) {
        dispatch({
          type: 'LUNA_FREE_DRAFT',
          bonusId: lunaFreeBonus.id,
          sector,
          tileId: tile.id,
        });
      } else {
        openReplacePrompt({
          action: { kind: 'lunaFree', bonusId: lunaFreeBonus.id, sector, tileId: tile.id },
        });
      }
      return;
    }

    // 3. Free any action (Observatory)
    if (freeAnyBonus) {
      if (activePlayer.reserve.includes(null)) {
        dispatch({
          type: 'DRAFT_TILE',
          dieId: '',
          sector,
          tileId: tile.id,
          dustDelta: 0,
          useFreeBonusId: freeAnyBonus.id,
        });
      } else {
        openReplacePrompt({
          action: {
            kind: 'draft',
            sector,
            tileId: tile.id,
            dieId: '',
            useFreeBonusId: freeAnyBonus.id,
          },
        });
      }
      return;
    }

    // 4. Normal draft using selected die
    if (selectedDie && legalDraftMap.has(sector)) {
      const delta = ((sector - selectedDie.value + 9) % 6) - 3;
      if (activePlayer.reserve.includes(null)) {
        dispatch({
          type: 'DRAFT_TILE',
          dieId: selectedDie.id,
          sector,
          tileId: tile.id,
          dustDelta: delta,
        });
      } else {
        openReplacePrompt({
          action: { kind: 'draft', sector, tileId: tile.id, dieId: selectedDie.id },
        });
      }
      return;
    }

    // 5. Fallback: K06 allows buying any market tile for 2 coins!
    if (canBuyEclipse && hasK06) {
      if (activePlayer.reserve.includes(null)) {
        dispatch({ type: 'BUY_ECLIPSE_TILE', tileId: tile.id, fromSector: sector });
      } else {
        openReplacePrompt({ action: { kind: 'eclipse', tileId: tile.id, fromSector: sector } });
      }
      return;
    }

    // Otherwise open tile inspector
    inspectTile(tile);
  };

  const handleEclipseBuy = (tile: Tile) => {
    if (!canBuyEclipse) {
      inspectTile(tile);
      return;
    }
    if (activePlayer.reserve.includes(null)) {
      dispatch({ type: 'BUY_ECLIPSE_TILE', tileId: tile.id });
    } else {
      openReplacePrompt({ action: { kind: 'eclipse', tileId: tile.id } });
    }
  };

  const lunaPercent = ((game.lunaPosition + 3) / 6) * 100;

  return (
    <div className="art-panel rounded-2xl flex flex-col overflow-hidden h-full">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[#D4AF6A]/20 bg-[#0D141E]/85">
        <div>
          <div className="font-serif-deco font-bold text-sm sm:text-base tracking-wide text-[#ECD29B]">
            Загальний Стіл · Астролябія
          </div>
          <div className="text-[10px] text-[#9FA8B3]">
            6 секторів ринку · Міст Луни · Ціль Фази
          </div>
        </div>
        <div
          className="flex items-center gap-1.5 px-2 py-1 rounded-full text-[11px] border"
          style={{
            backgroundColor: ZONES[game.lunaFocusZone].fillDark,
            borderColor: ZONES[game.lunaFocusZone].border,
            color: ZONES[game.lunaFocusZone].text,
          }}
          title="Погляд Луни: +3 очки за закриття регіону цього типу у поточній фазі"
        >
          <ZoneIconSVG zone={game.lunaFocusZone} className="w-3.5 h-3.5" />
          <span className="font-medium">+3 {ZONES[game.lunaFocusZone].shortName}</span>
        </div>
      </div>

      <div className={`flex-1 overflow-y-auto p-2.5 sm:p-3 space-y-3`}>
        {/* Golden Bridge of Luna */}
        <div className="rounded-xl p-2.5 bg-gradient-to-b from-[#162130]/90 to-[#0C121B]/95 border border-[#D4AF6A]/30">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[#9FA8B3] mb-1.5">
            <span className="text-[#ECD29B]">☾ {game.players[0].name}</span>
            <span className="text-[#D4AF6A] font-semibold">Золотий Міст Луни</span>
            <span className="text-[#CFE1F2]">{game.players[1].name} ◉</span>
          </div>

          <div className="relative h-12 flex items-center px-3">
            {/* Bridge track line */}
            <div className="absolute inset-x-4 h-1 rounded-full bg-gradient-to-r from-[#D4AF6A]/65 via-[#8C7244]/40 to-[#CFE1F2]/65" />
            {/* 7 notch positions */}
            <div className="relative w-full flex justify-between items-center z-10">
              {[-3, -2, -1, 0, 1, 2, 3].map((pos) => {
                const abs = Math.abs(pos);
                const reward = abs === 0 ? '0' : abs === 1 ? '+2' : abs === 2 ? '+4' : '+6★';
                return (
                  <div key={pos} className="flex flex-col items-center">
                    <div
                      className={`w-2.5 h-2.5 rounded-full border ${
                        pos === game.lunaPosition
                          ? 'bg-[#FFF3C4] border-[#D4AF6A] scale-125'
                          : 'bg-[#121A24] border-[#8C7244]/70'
                      }`}
                    />
                    <span className="text-[9px] mt-1 text-[#9FA8B3]">{reward}</span>
                  </div>
                );
              })}
            </div>
            {/* Animated white cat Luna */}
            <motion.div
              className="absolute -top-2 z-20 pointer-events-none"
              animate={{ left: `calc(${lunaPercent}% - 22px)` }}
              transition={{ type: 'spring', stiffness: 220, damping: 24 }}
            >
              <LunaCatSVG className="w-11 h-10 drop-shadow-[0_0_10px_rgba(255,243,196,0.5)]" glow={false} />
            </motion.div>
          </div>

          {/* Initiative + Phase Goal row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2 pt-2 border-t border-[#D4AF6A]/15">
            <div className="flex items-center justify-between text-[11px] bg-[#0B1017]/60 px-2.5 py-1.5 rounded-lg border border-[#D4AF6A]/15">
              <span className="text-[#9FA8B3]">Порядок ходу:</span>
              <span className="font-semibold text-[#EFE7D8]">
                {game.turnOrder[0] === 0 ? '☾' : '◉'} {game.players[game.turnOrder[0]].name} →{' '}
                {game.turnOrder[1] === 0 ? '☾' : '◉'}
              </span>
            </div>

            {goalDef && currentGoal && (
              <div className="flex items-center justify-between gap-2 text-[11px] bg-[#0B1017]/60 px-2.5 py-1.5 rounded-lg border border-[#D4AF6A]/25">
                <div className="min-w-0 flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-[#ECD29B] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[#ECD29B] font-semibold truncate text-[10.5px]">
                      {goalDef.name} (+{currentGoal.reward})
                    </div>
                    <div className="text-[9.5px] text-[#9FA8B3] truncate">{goalDef.shortText}</div>
                  </div>
                </div>
                <div className="font-serif-deco font-bold text-xs shrink-0 text-[#EFE7D8]">
                  {g0}:{g1}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Shared Dice Strip (Classic Eclipse Die OR Astrolabe shared pool) */}
        {game.settings.diceMode === 'classic' ? (
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#161224]/90 border border-[#A379BC]/35">
            <div className="flex items-center gap-2.5">
              <DieFaceSVG value={game.eclipseDie} size={38} isEclipse used={game.eclipseDieClaimedBy !== null} />
              <div>
                <div className="text-xs font-semibold text-[#DFC9EE]">
                  Кубик Затьмарення ({game.eclipseDie})
                </div>
                <div className="text-[10px] text-[#9FA8B3]">
                  {game.eclipseDieClaimedBy !== null
                    ? `Використав: ${game.players[game.eclipseDieClaimedBy].name}`
                    : 'Бонусний 3-й кубик раунду за 1 пил'}
                </div>
              </div>
            </div>
            {game.eclipseDieClaimedBy === null && (
              <button
                onClick={() => dispatch({ type: 'CLAIM_ECLIPSE_DIE' })}
                disabled={activePlayer.dust < 1}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-[#C79EE5]/60 bg-[#583B69]/50 hover:bg-[#583B69]/80 text-[#F0DFF9] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
              >
                Взяти (1✦)
              </button>
            )}
          </div>
        ) : (
          <div className="p-2.5 rounded-xl bg-[#161224]/90 border border-[#D4AF6A]/35">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold text-[#ECD29B]">
                Спільний пул Астролябії (по 1 кубику за хід)
              </span>
              {astrolabeDieUsedThisTurn && (
                <span className="text-[10px] text-[#47A888]">Кубик використано ✓</span>
              )}
            </div>
            <div className="flex items-center justify-center gap-3">
              {game.astrolabeDice.map((d) => (
                <button
                  key={d.id}
                  onClick={() => !d.used && !astrolabeDieUsedThisTurn && selectDie(d.id)}
                  disabled={d.used || astrolabeDieUsedThisTurn}
                  className="cursor-pointer disabled:cursor-default"
                >
                  <DieFaceSVG
                    value={d.value}
                    size={42}
                    used={d.used}
                    selected={selectedDieId === d.id && !astrolabeDieUsedThisTurn}
                  />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Pool Bonus selection prompt */}
        {poolBonus && (
          <div className="p-2.5 rounded-xl bg-[#1D4B6B]/45 border border-[#4F97C7] flex items-center justify-between gap-2">
            <div className="text-xs text-[#E4F4FD]">
              <strong>Озеро Снів:</strong> оберіть {poolBonus.maxAdjacent === 2 ? 'до 2 сусідніх секторів' : 'сектор'} з Есенціями нижче.
            </div>
            <div className="flex gap-1.5 shrink-0">
              {selectedPoolSectors.length > 0 && (
                <button
                  onClick={() =>
                    dispatch({
                      type: 'PICK_POOL_SECTORS',
                      bonusId: poolBonus.id,
                      sectors: selectedPoolSectors as DieValue[],
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-[#4F97C7] text-[#0B1017] text-xs font-bold cursor-pointer"
                >
                  Забрати ({selectedPoolSectors.join(',')})
                </button>
              )}
              <button
                onClick={() => dispatch({ type: 'SKIP_PENDING_BONUS', bonusId: poolBonus.id })}
                className="px-2 py-1 rounded-lg border border-[#9FA8B3]/50 text-[#CBD3DD] text-[11px] cursor-pointer"
              >
                Пропустити
              </button>
            </div>
          </div>
        )}

        {/* 6 Market Sectors */}
        <div
          className={`grid gap-2 ${
            expanded ? 'grid-cols-2 lg:grid-cols-3' : 'grid-cols-2'
          }`}
        >
          {SECTORS.map((sector) => {
            const mSector = game.market[sector];
            const isDraftable = legalDraftMap.has(sector) && !poolBonus;
            const dustCost = legalDraftMap.get(sector) ?? 0;
            const isPoolSelected = selectedPoolSectors.includes(sector);
            const hasEssences = mSector.essences.length > 0;
            const sectorClickAllowed = Boolean(poolBonus && hasEssences);

            return (
              <div
                key={sector}
                onClick={() => {
                  if (sectorClickAllowed) {
                    togglePoolSector(sector, poolBonus?.maxAdjacent ?? 1);
                  }
                }}
                className={`rounded-xl p-2 border transition-all ${
                  isPoolSelected
                    ? 'bg-[#1D4B6B]/65 border-[#85C7EE] shadow-[0_0_12px_rgba(79,151,199,0.45)]'
                    : sectorClickAllowed
                      ? 'bg-[#1D4B6B]/30 border-[#4F97C7]/70 cursor-pointer hover:bg-[#1D4B6B]/45'
                      : isDraftable
                        ? 'bg-[#182230]/95 border-[#D4AF6A]/75 shadow-[0_0_14px_rgba(212,175,106,0.18)]'
                        : 'bg-[#0F1620]/90 border-[#D4AF6A]/20'
                }`}
              >
                {/* Sector header */}
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-md bg-[#D4AF6A]/15 border border-[#D4AF6A]/50 flex items-center justify-center font-serif-deco font-bold text-sm text-[#ECD29B]">
                      {sector}
                    </span>
                    {isDraftable && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#D4AF6A]/20 text-[#ECD29B]">
                        {dustCost === 0 ? 'Готово' : `-${dustCost}✦`}
                      </span>
                    )}
                    {!isDraftable && selectedDie && getMinDustCost(activePlayer, selectedDie.value, sector, 'draft') <= activePlayer.dust && mSector.tiles.length > 0 && !poolBonus && (
                      <span className="text-[9px] text-[#9FA8B3]">можна</span>
                    )}
                  </div>

                  {/* Star Essences stacked in this sector */}
                  <div className="flex items-center gap-1 flex-wrap justify-end">
                    {mSector.essences.map((e, i) => (
                      <EssenceGemSVG key={i} value={e} size={expanded ? 22 : 18} />
                    ))}
                  </div>
                </div>

                {/* Tiles in sector */}
                <div className="flex gap-1.5 min-h-[54px]">
                  {mSector.tiles.length === 0 ? (
                    <div className="flex-1 rounded-lg border border-dashed border-[#D4AF6A]/15 flex items-center justify-center text-[10px] text-[#687382]">
                      Порожньо
                    </div>
                  ) : (
                    mSector.tiles.map((tile) => {
                      const zm = ZONES[tile.zone];
                      return (
                        <div key={tile.id} className="relative flex-1 group">
                          <button
                            onClick={(ev) => {
                              ev.stopPropagation();
                              handleDraftClick(sector, tile);
                            }}
                            className={`w-full h-full min-h-[54px] rounded-lg px-1.5 py-1.5 border flex items-center justify-center transition-transform cursor-pointer ${
                              isDraftable
                                ? 'hover:scale-[1.03] active:scale-95 ring-1 ring-[#ECD29B]/55'
                                : 'opacity-90 hover:opacity-100'
                            }`}
                            style={{
                              background: `linear-gradient(165deg, ${zm.fill}, ${zm.fillDark})`,
                              borderColor: isDraftable ? '#ECD29B' : zm.border,
                            }}
                          >
                            <TileChipContent tile={tile} compact={!expanded} />
                          </button>
                          <button
                            onClick={(ev) => {
                              ev.stopPropagation();
                              inspectTile(tile);
                            }}
                            className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-[#0B1017]/80 text-[#D4AF6A] opacity-70 hover:opacity-100 cursor-pointer"
                            title="Опис плитки"
                          >
                            <Info className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Eclipse Market (Buy for 2 Coins) */}
        <div className="rounded-xl p-2.5 bg-gradient-to-r from-[#1A1320]/90 via-[#121620]/95 to-[#1A1320]/90 border border-[#C45A6F]/35">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F3C5CE]">
              <Sparkles className="w-3.5 h-3.5 text-[#ECD29B]" />
              Затьмарений ринок (2 монети · 1 раз/хід)
            </div>
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full ${
                canBuyEclipse
                  ? 'bg-[#D4AF6A]/20 text-[#ECD29B] border border-[#D4AF6A]/45'
                  : 'bg-[#0B1017]/70 text-[#86909C]'
              }`}
            >
              {activePlayer.boughtEclipseThisTurn
                ? 'Куплено'
                : activePlayer.coins < 2
                  ? `Треба 2● (${activePlayer.coins})`
                  : 'Доступно!'}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {game.eclipseMarket.length === 0 ? (
              <div className="col-span-4 text-center py-2 text-[11px] text-[#7D8793]">
                Порожньо у цій фазі
              </div>
            ) : (
              game.eclipseMarket.map((tile) => {
                const zm = ZONES[tile.zone];
                return (
                  <div key={tile.id} className="relative">
                    <button
                      onClick={() => handleEclipseBuy(tile)}
                      className={`w-full min-h-[54px] rounded-lg px-1 py-1.5 border flex items-center justify-center cursor-pointer transition-transform ${
                        canBuyEclipse ? 'hover:scale-[1.03] ring-1 ring-[#D4AF6A]/45' : 'opacity-80'
                      }`}
                      style={{
                        background: `linear-gradient(165deg, ${zm.fill}, ${zm.fillDark})`,
                        borderColor: canBuyEclipse ? '#ECD29B' : zm.border,
                      }}
                    >
                      <TileChipContent tile={tile} compact={!expanded} />
                    </button>
                    <button
                      onClick={(ev) => {
                        ev.stopPropagation();
                        inspectTile(tile);
                      }}
                      className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-[#0B1017]/80 text-[#D4AF6A] cursor-pointer"
                    >
                      <Info className="w-2.5 h-2.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
