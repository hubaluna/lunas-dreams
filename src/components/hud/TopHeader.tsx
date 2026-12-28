import React from 'react';
import { BookOpen, Columns3, Eye, Home, LayoutGrid, ScrollText, User } from 'lucide-react';
import type { GameState } from '../../engine/types';
import { useGameStore, type ViewMode } from '../../store/useGameStore';

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

export const TopHeader: React.FC<{ game: GameState }> = ({ game }) => {
  const { viewMode, setViewMode, openRules, toggleLogModal, returnToLobby } = useGameStore();
  const activePid = game.turnOrder[game.activePlayerIndex];

  const views: Array<{ id: ViewMode; label: string; shortLabel: string; icon: React.ReactNode }> = [
    {
      id: 'overview',
      label: 'Огляд',
      shortLabel: 'Огляд',
      icon: <Columns3 className="w-3.5 h-3.5" />,
    },
    {
      id: 'table',
      label: 'Загальний стіл',
      shortLabel: 'Стіл',
      icon: <LayoutGrid className="w-3.5 h-3.5" />,
    },
    {
      id: 'myBoard',
      label: 'Моя плашка',
      shortLabel: 'Моя',
      icon: <User className="w-3.5 h-3.5" />,
    },
    {
      id: 'opponentBoard',
      label: 'Суперник',
      shortLabel: 'Суп.',
      icon: <Eye className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#D4AF6A]/25 bg-[#0B1017]/95 backdrop-blur-md">
      <div className="max-w-[1680px] mx-auto px-2.5 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        {/* Left: Player scores & Phase */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* P0 pill */}
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border transition ${
              activePid === 0
                ? 'bg-[#2C2414] border-[#ECD29B] shadow-[0_0_12px_rgba(236,210,155,0.28)]'
                : 'bg-[#121A24] border-[#D4AF6A]/25 opacity-80'
            }`}
          >
            <span className="text-[#ECD29B] text-sm">☾</span>
            <span className="hidden sm:inline text-xs font-medium text-[#EFE7D8] max-w-[90px] truncate">
              {game.players[0].name}
            </span>
            <span className="font-serif-deco font-bold text-base leading-none text-[#ECD29B]">
              {game.players[0].vp}
            </span>
          </div>

          {/* Phase & Round indicator */}
          <div className="flex flex-col items-center px-1.5">
            <div className="flex items-center gap-1 text-[11px] font-serif-deco font-bold tracking-widest">
              {Array.from({ length: game.settings.phasesCount }, (_, i) => {
                const ph = i + 1;
                const isCurr = ph === game.phase;
                const isPast = ph < game.phase;
                return (
                  <span
                    key={ph}
                    className={
                      isCurr
                        ? 'text-[#FFF3C4] underline underline-offset-4 decoration-[#D4AF6A]'
                        : isPast
                          ? 'text-[#D4AF6A]/55'
                          : 'text-[#636F7E]'
                    }
                  >
                    {ROMAN[i]}
                  </span>
                );
              })}
            </div>
            <div className="text-[9.5px] text-[#9FA8B3] tracking-wide">
              Раунд {game.round}/5
            </div>
          </div>

          {/* P1 pill */}
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border transition ${
              activePid === 1
                ? 'bg-[#19283A] border-[#CFE1F2] shadow-[0_0_12px_rgba(207,225,242,0.28)]'
                : 'bg-[#121A24] border-[#D4AF6A]/25 opacity-80'
            }`}
          >
            <span className="text-[#CFE1F2] text-sm">◉</span>
            <span className="hidden sm:inline text-xs font-medium text-[#EFE7D8] max-w-[90px] truncate">
              {game.players[1].name}
            </span>
            <span className="font-serif-deco font-bold text-base leading-none text-[#CFE1F2]">
              {game.players[1].vp}
            </span>
          </div>
        </div>

        {/* Center: Prominent View Switcher */}
        <nav
          aria-label="Перемикач виду поля"
          className="flex items-center p-0.5 rounded-xl bg-[#121A24] border border-[#D4AF6A]/30 order-3 w-full sm:order-2 sm:w-auto justify-between sm:justify-center"
        >
          {views.map((v) => {
            const active = viewMode === v.id;
            return (
              <button
                key={v.id}
                onClick={() => setViewMode(v.id)}
                className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-b from-[#D4AF6A] to-[#B08A45] text-[#0B1017] font-semibold shadow-sm'
                    : 'text-[#CBD3DD] hover:text-[#FFF3C4] hover:bg-white/5'
                }`}
              >
                {v.icon}
                <span className="sm:hidden">{v.shortLabel}</span>
                <span className="hidden sm:inline">{v.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Guide / Log / Lobby */}
        <div className="flex items-center gap-1.5 order-2 sm:order-3">
          <button
            onClick={() => openRules('quick')}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D4AF6A]/40 bg-[#182230] hover:bg-[#223044] text-[#ECD29B] text-xs font-medium cursor-pointer transition"
            title="Як грати"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Як грати</span>
          </button>
          <button
            onClick={() => toggleLogModal(true)}
            className="p-1.5 rounded-lg border border-[#D4AF6A]/25 bg-[#121A24] hover:bg-[#1E2A3A] text-[#CBD3DD] cursor-pointer transition"
            title="Лог ходів"
          >
            <ScrollText className="w-4 h-4" />
          </button>
          <button
            onClick={returnToLobby}
            className="p-1.5 rounded-lg border border-[#D4AF6A]/25 bg-[#121A24] hover:bg-[#1E2A3A] text-[#CBD3DD] cursor-pointer transition"
            title="В меню / Лобі"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
