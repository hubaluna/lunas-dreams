import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Trophy } from 'lucide-react';
import { PHASE_GOAL_DEFS, ZONES } from '../../engine/catalog';
import { getLegalDraftSectors, getMinDustCost } from '../../engine/legalMoves';
import { getMapById } from '../../engine/maps';
import { evaluatePhaseGoalValue, hasKnowledge } from '../../engine/scoring';
import type { DieValue, GameState, Tile } from '../../engine/types';
import { useGameStore } from '../../store/useGameStore';
import {
  DieFaceSVG,
  EssenceGemSVG,
  HexTileButton,
  LunaCatSVG,
  ZoneIconSVG,
} from '../art/ArtIcons';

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
    if (poolBonus) return;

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

    if (canBuyEclipse && hasK06) {
      if (activePlayer.reserve.includes(null)) {
        dispatch({ type: 'BUY_ECLIPSE_TILE', tileId: tile.id, fromSector: sector });
      } else {
        openReplacePrompt({ action: { kind: 'eclipse', tileId: tile.id, fromSector: sector } });
      }
      return;
    }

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

  // Compute arched position along the ornate golden bridge for Luna (-3..+3)
  const norm = (game.lunaPosition + 3) / 6; // 0..1
  const lunaLeftPct = 10 + norm * 80;
  // Parabolic arc height (highest at center 0)
  const arcOffsetPx = Math.round(14 * (1 - Math.pow((norm - 0.5) * 2, 2)));

  return (
    <div className="art-panel rounded-2xl flex flex-col overflow-hidden h-full">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[#D4AF6A]/25 bg-[#090E16]/85">
        <div>
          <div className="font-serif-deco font-bold text-sm sm:text-base tracking-wide text-[#F4DCA1]">
            Загальний Стіл · Астролябія
          </div>
          <div className="text-[10px] text-[#9FA8B3]">
            6 секторів ринку · Міст Луни · Ціль Фази
          </div>
        </div>
        <div
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] border shadow-inner"
          style={{
            backgroundColor: ZONES[game.lunaFocusZone].fillDark,
            borderColor: ZONES[game.lunaFocusZone].border,
            color: ZONES[game.lunaFocusZone].text,
          }}
          title="Погляд Луни: +3 очки за закриття регіону цього типу у поточній фазі"
        >
          <ZoneIconSVG zone={game.lunaFocusZone} className="w-3.5 h-3.5" />
          <span className="font-semibold">+3 {ZONES[game.lunaFocusZone].shortName}</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 sm:p-3 space-y-3">
        {/* Ornate Arched Golden Bridge of Luna */}
        <div className="rounded-xl p-2.5 bg-gradient-to-b from-[#162132]/85 to-[#090E16]/95 border border-[#D4AF6A]/35 relative overflow-hidden">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[#9FA8B3] mb-0.5">
            <span className="text-[#ECD29B] font-medium">☾ {game.players[0].name}</span>
            <span className="text-[#D4AF6A] font-serif-deco font-bold text-xs tracking-widest">
              Золотий Міст Луни
            </span>
            <span className="text-[#CFE1F2] font-medium">{game.players[1].name} ◉</span>
          </div>

          <div className="relative h-20 flex items-end pb-4">
            {/* Ornate antique-brass arched bridge SVG */}
            <svg
              viewBox="0 0 360 72"
              className="absolute inset-0 w-full h-full pointer-events-none"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="bridgeBrass" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#9C7834" />
                  <stop offset="30%" stopColor="#F4DCA1" />
                  <stop offset="50%" stopColor="#FFF0BE" />
                  <stop offset="70%" stopColor="#E5C67E" />
                  <stop offset="100%" stopColor="#7C90A6" />
                </linearGradient>
                <linearGradient id="bridgeStone" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3B2E16" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#120E07" stopOpacity="0.98" />
                </linearGradient>
              </defs>
              {/* Solid stone arch deck */}
              <path
                d="M 18 58 Q 180 28 342 58 L 342 66 Q 180 39 18 66 Z"
                fill="url(#bridgeStone)"
                stroke="url(#bridgeBrass)"
                strokeWidth="1.4"
              />
              {/* Delicate underside arch filigree */}
              <path
                d="M 28 66 Q 180 42 332 66"
                fill="none"
                stroke="url(#bridgeBrass)"
                strokeWidth="0.9"
                strokeOpacity="0.55"
                strokeDasharray="3 5"
              />
              {/* Upper handrail highlight */}
              <path
                d="M 22 56 Q 180 25 338 56"
                fill="none"
                stroke="#F7E4A6"
                strokeWidth="1.1"
                strokeOpacity="0.7"
              />
            </svg>

            {/* 7 lunar phase nodes along bridge */}
            <div className="relative w-full flex justify-between items-center px-[7%] z-10 translate-y-2">
              {[-3, -2, -1, 0, 1, 2, 3].map((pos) => {
                const abs = Math.abs(pos);
                const reward = abs === 0 ? '0' : abs === 1 ? '+2' : abs === 2 ? '+4' : '+6★';
                const nodeLift = Math.round(11 * (1 - Math.pow(pos / 3, 2)));
                const isCurr = pos === game.lunaPosition;
                return (
                  <div
                    key={pos}
                    className="flex flex-col items-center"
                    style={{ transform: `translateY(${-nodeLift}px)` }}
                  >
                    <div
                      className={`w-2.5 h-2.5 rounded-full border transition ${
                        isCurr
                          ? 'bg-[#FFF5CE] border-[#E7C982] shadow-[0_0_10px_#FFE8A3] scale-125'
                          : 'bg-[#101722] border-[#9C7C42]'
                      }`}
                    />
                    <span
                      className={`text-[9px] mt-1 font-semibold ${
                        isCurr ? 'text-[#FFF3C4]' : 'text-[#9FA8B3]'
                      }`}
                    >
                      {reward}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Real transparent white cat Luna standing ON the arch */}
            <motion.div
              className="absolute z-20 pointer-events-none"
              animate={{
                left: `calc(${lunaLeftPct}% - 26px)`,
                bottom: `${22 + arcOffsetPx}px`,
              }}
              transition={{ type: 'spring', stiffness: 200, damping: 24 }}
            >
              <LunaCatSVG className="w-[54px] h-[44px]" glow />
            </motion.div>
          </div>

          {/* Initiative + Phase Goal row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1 pt-2 border-t border-[#D4AF6A]/18">
            <div className="flex items-center justify-between text-[11px] bg-[#080C12]/75 px-2.5 py-1.5 rounded-lg border border-[#D4AF6A]/18">
              <span className="text-[#9FA8B3]">Порядок ходу:</span>
              <span className="font-semibold text-[#F4ECDE]">
                {game.turnOrder[0] === 0 ? '☾' : '◉'} {game.players[game.turnOrder[0]].name} →{' '}
                {game.turnOrder[1] === 0 ? '☾' : '◉'}
              </span>
            </div>

            {goalDef && currentGoal && (
              <div className="flex items-center justify-between gap-2 text-[11px] bg-[#080C12]/75 px-2.5 py-1.5 rounded-lg border border-[#D4AF6A]/28">
                <div className="min-w-0 flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-[#ECD29B] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[#ECD29B] font-semibold truncate text-[10.5px]">
                      {goalDef.name} (+{currentGoal.reward})
                    </div>
                    <div className="text-[9.5px] text-[#9FA8B3] truncate">{goalDef.shortText}</div>
                  </div>
                </div>
                <div className="font-serif-deco font-bold text-xs shrink-0 text-[#F4ECDE]">
                  {g0}:{g1}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Shared Dice Strip (Classic Eclipse Die OR Astrolabe shared pool) */}
        {game.settings.diceMode === 'classic' ? (
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-gradient-to-r from-[#171226]/92 to-[#101321]/92 border border-[#B489CE]/38">
            <div className="flex items-center gap-2.5">
              <DieFaceSVG
                value={game.eclipseDie}
                size={38}
                isEclipse
                used={game.eclipseDieClaimedBy !== null}
              />
              <div>
                <div className="text-xs font-semibold text-[#E3CEF2]">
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
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-[#C79EE5]/65 bg-[#523663]/65 hover:bg-[#6A4580]/80 text-[#F5E8FC] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
              >
                Взяти (1✦)
              </button>
            )}
          </div>
        ) : (
          <div className="p-2.5 rounded-xl bg-[#161224]/92 border border-[#D4AF6A]/35">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold text-[#ECD29B]">
                Спільний пул Астролябії (по 1 кубику за хід)
              </span>
              {astrolabeDieUsedThisTurn && (
                <span className="text-[10px] text-[#55BD99]">Кубик використано ✓</span>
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
          <div className="p-2.5 rounded-xl bg-[#164261]/55 border border-[#5CA6D9] flex items-center justify-between gap-2">
            <div className="text-xs text-[#E4F4FD]">
              <strong>Озеро Снів:</strong> оберіть{' '}
              {poolBonus.maxAdjacent === 2 ? 'до 2 сусідніх секторів' : 'сектор'} з Есенціями нижче.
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
                  className="px-2.5 py-1 rounded-lg bg-[#5CA6D9] text-[#0B1017] text-xs font-bold cursor-pointer"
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

        {/* 6 Market Sectors with TRUE hexagonal sculpted tiles */}
        <div className={`grid gap-2 ${expanded ? 'grid-cols-2 lg:grid-cols-3' : 'grid-cols-2'}`}>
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
                    ? 'bg-[#164261]/70 border-[#8ED0FC] shadow-[0_0_14px_rgba(92,166,217,0.45)]'
                    : sectorClickAllowed
                      ? 'bg-[#164261]/35 border-[#5CA6D9]/75 cursor-pointer hover:bg-[#164261]/55'
                      : isDraftable
                        ? 'bg-[#17212F]/92 border-[#E7C982]/75 shadow-[0_0_16px_rgba(212,175,106,0.2)]'
                        : 'bg-[#0B111A]/88 border-[#D4AF6A]/22'
                }`}
              >
                {/* Sector header medallion + essences */}
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="w-6 h-6 rounded-full bg-gradient-to-b from-[#2A2212] to-[#0E0B06] border-[1.5px] border-[#D4AF6A] flex items-center justify-center font-serif-deco font-bold text-sm text-[#F4DCA1] shadow-sm">
                      {sector}
                    </span>
                    {isDraftable && (
                      <span className="text-[9.5px] font-semibold px-1.5 py-0.5 rounded-full bg-[#D4AF6A]/22 text-[#FFF1C4] border border-[#D4AF6A]/45">
                        {dustCost === 0 ? 'Взяти' : `-${dustCost}✦`}
                      </span>
                    )}
                    {!isDraftable &&
                      selectedDie &&
                      getMinDustCost(activePlayer, selectedDie.value, sector, 'draft') <=
                        activePlayer.dust &&
                      mSector.tiles.length > 0 &&
                      !poolBonus && (
                        <span className="text-[9px] text-[#9FA8B3]">можна</span>
                      )}
                  </div>

                  <div className="flex items-center gap-1 flex-wrap justify-end">
                    {mSector.essences.map((e, i) => (
                      <EssenceGemSVG key={i} value={e} size={expanded ? 21 : 18} />
                    ))}
                  </div>
                </div>

                {/* True Hex Tiles */}
                <div className="flex items-center justify-center gap-2 min-h-[66px]">
                  {mSector.tiles.length === 0 ? (
                    <div className="text-[10px] text-[#5C6673]">Порожньо</div>
                  ) : (
                    mSector.tiles.map((tile) => (
                      <HexTileButton
                        key={tile.id}
                        tile={tile}
                        size={expanded ? 'md' : 'sm'}
                        highlighted={isDraftable}
                        badgeText={isDraftable ? String(sector) : undefined}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          handleDraftClick(sector, tile);
                        }}
                        onInspect={(ev) => {
                          ev.stopPropagation();
                          inspectTile(tile);
                        }}
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Eclipse Market Vault (True Hex Tiles for 2 Coins) */}
        <div className="rounded-xl p-2.5 bg-gradient-to-r from-[#1A111F]/92 via-[#0F131D]/95 to-[#1A111F]/92 border border-[#D1687D]/38">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F6CBD4]">
              <Sparkles className="w-3.5 h-3.5 text-[#F4DCA1]" />
              Затьмарений ринок (2● · 1 раз/хід)
            </div>
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full ${
                canBuyEclipse
                  ? 'bg-[#D4AF6A]/22 text-[#F4DCA1] border border-[#D4AF6A]/50'
                  : 'bg-[#090D14]/80 text-[#86909C]'
              }`}
            >
              {activePlayer.boughtEclipseThisTurn
                ? 'Куплено'
                : activePlayer.coins < 2
                  ? `Треба 2● (${activePlayer.coins})`
                  : 'Доступно'}
            </span>
          </div>
          <div className="flex items-center justify-around gap-1.5 flex-wrap py-0.5">
            {game.eclipseMarket.length === 0 ? (
              <div className="text-center py-2 text-[11px] text-[#7D8793]">
                Порожньо у цій фазі
              </div>
            ) : (
              game.eclipseMarket.map((tile) => (
                <HexTileButton
                  key={tile.id}
                  tile={tile}
                  size={expanded ? 'md' : 'sm'}
                  highlighted={canBuyEclipse}
                  dimmed={!canBuyEclipse}
                  badgeText={canBuyEclipse ? '2●' : undefined}
                  onClick={() => handleEclipseBuy(tile)}
                  onInspect={(ev) => {
                    ev.stopPropagation();
                    inspectTile(tile);
                  }}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
