import React from 'react';
import { Compass, Sparkles, X } from 'lucide-react';
import { ZONES } from '../../engine/catalog';
import { getLegalDraftSectors, getLegalPlacementsWithCurrentDust } from '../../engine/legalMoves';
import type { DieValue, GameState } from '../../engine/types';
import { useGameStore } from '../../store/useGameStore';

export const TurnCoachBar: React.FC<{ game: GameState }> = ({ game }) => {
  const {
    selectedDieId,
    selectedReserveSlot,
    astrolabeDieUsedThisTurn,
    coachHint,
    showCoachBar,
    toggleCoachBar,
    clearCoachHint,
    aiThinking,
  } = useGameStore();

  if (!showCoachBar) return null;

  const activePid = game.turnOrder[game.activePlayerIndex];
  const player = game.players[activePid];
  const isAstrolabe = game.settings.diceMode === 'astrolabe';
  const dieList = isAstrolabe ? game.astrolabeDice : player.dice;
  const selectedDie =
    !astrolabeDieUsedThisTurn && selectedDieId
      ? dieList.find((d) => d.id === selectedDieId && !d.used) ?? null
      : null;

  const allDiceDone = isAstrolabe
    ? astrolabeDieUsedThisTurn || game.astrolabeDice.every((d) => d.used)
    : player.dice.every((d) => d.used);

  let message = '';
  let accent = false;

  if (aiThinking) {
    message = 'Архіваріус Луни обмірковує свій хід...';
    accent = true;
  } else if (coachHint) {
    message = coachHint;
    accent = true;
  } else if (game.pendingBonuses.length > 0) {
    const b = game.pendingBonuses[0];
    message = `Бонус «${b.source}»: виконайте підсвічену безкоштовну дію або натисніть «Пропустити».`;
    accent = true;
  } else if (allDiceDone) {
    message = 'Усі кубики використано! Натисніть золоту кнопку «Хід →», щоб передати чергу.';
    accent = true;
  } else if (!selectedDie) {
    message = 'Крок 1: оберіть активний кубик у нижній панелі.';
  } else if (selectedReserveSlot !== null) {
    const tile = player.reserve[selectedReserveSlot];
    if (tile) {
      const legal = getLegalPlacementsWithCurrentDust(game, player, tile, selectedDie.value, false);
      if (legal.length > 0) {
        message = `Крок 2: натисніть двічі на підсвічений гекс «${ZONES[tile.zone].name}» (доступно: ${legal.length}).`;
        accent = true;
      } else {
        message = `Плитку «${ZONES[tile.zone].name}» зараз не можна поставити: потрібен вільний суміжний гекс цього кольору й достатньо пилу для цифри.`;
      }
    }
  } else {
    const drafts = getLegalDraftSectors(game, player, selectedDie.value, false);
    const hasReserve = player.reserve.some(Boolean);
    const sectorsList = drafts.slice(0, 4).map((d) => d.sector).join(', ');
    if (hasReserve) {
      message = `Кубик (${selectedDie.value}): оберіть плитку з Резерву для будівництва, або візьміть нову зі столу (сектори: ${sectorsList || '—'}).`;
    } else {
      message = `Кубик (${selectedDie.value}): перейдіть на «Загальний стіл» і візьміть плитку в Резерв (доступні сектори: ${sectorsList || '—'}).`;
    }
  }

  return (
    <div
      className={`flex items-center justify-between gap-2 px-3 py-1 rounded-xl text-[11px] border transition ${
        accent
          ? 'bg-[#2A2010]/85 border-[#E7C982]/55 text-[#FFF2C4]'
          : 'bg-[#090E16]/85 border-[#D4AF6A]/22 text-[#BAC4D0]'
      }`}
    >
      <div className="flex items-center gap-1.5 min-w-0">
        {accent ? (
          <Sparkles className="w-3.5 h-3.5 text-[#F4DCA1] shrink-0" />
        ) : (
          <Compass className="w-3.5 h-3.5 text-[#D4AF6A] shrink-0" />
        )}
        <span className="truncate">{message}</span>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        {coachHint && (
          <button
            onClick={clearCoachHint}
            className="text-[10px] underline text-[#E7C982] cursor-pointer px-1"
          >
            Ок
          </button>
        )}
        <button
          onClick={toggleCoachBar}
          className="p-0.5 rounded hover:bg-white/10 text-[#9FA8B3] cursor-pointer"
          title="Сховати рядок підказок"
        >
          <X className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};

export function findMarketSectorsForZone(game: GameState, zone: string): DieValue[] {
  const out: DieValue[] = [];
  for (const s of [1, 2, 3, 4, 5, 6] as DieValue[]) {
    if (game.market[s].tiles.some((t) => t.zone === zone)) {
      out.push(s);
    }
  }
  return out;
}
