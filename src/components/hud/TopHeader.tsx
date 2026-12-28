import React from 'react';
import {
  BookOpen,
  Columns3,
  Eye,
  Home,
  LayoutGrid,
  Music,
  ScrollText,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { GameState } from '../../engine/types';
import { useGameStore, type ViewMode } from '../../store/useGameStore';

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

export const TopHeader: React.FC<{ game: GameState }> = ({ game }) => {
  const {
    viewMode,
    musicEnabled,
    sfxEnabled,
    setViewMode,
    toggleMusic,
    toggleSfx,
    openRules,
    toggleLogModal,
    returnToLobby,
  } = useGameStore();
  const activePid = game.turnOrder[game.activePlayerIndex];

  const views: Array<{ id: ViewMode; label: string; shortLabel: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Огляд', shortLabel: 'Огляд', icon: <Columns3 className="w-3 h-3" /> },
    { id: 'table', label: 'Загальний стіл', shortLabel: 'Стіл', icon: <LayoutGrid className="w-3 h-3" /> },
    { id: 'myBoard', label: 'Моя плашка', shortLabel: 'Моя', icon: <User className="w-3 h-3" /> },
    { id: 'opponentBoard', label: 'Суперник', shortLabel: 'Суп.', icon: <Eye className="w-3 h-3" /> },
  ];

  return (
    <header className="sticky top-0 z-30 bg-[#070B11]/88 backdrop-blur-md border-b border-[#D4AF6A]/32">
      <div className="max-w-[1680px] mx-auto px-2.5 sm:px-4 pt-2 pb-1.5 space-y-1.5">
        {/* Top luxury bar: (☾ 14) — I II •III IV V — (🌕 12) */}
        <div className="flex items-center justify-between gap-2">
          <div
            className={`score-pill rounded-full px-3 py-1 flex items-center gap-2 transition ${
              activePid === 0
                ? 'ring-1 ring-[#F4DCA1]/85 shadow-[0_0_16px_rgba(244,220,161,0.34)]'
                : 'opacity-75'
            }`}
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" fill="none">
              <path
                d="M15.5 3.5a8.5 8.5 0 1 0 5.5 14.5A6.8 6.8 0 1 1 15.5 3.5z"
                fill="#E8C97F"
                stroke="#8C7244"
                strokeWidth="0.9"
              />
            </svg>
            <span className="font-serif-deco font-bold text-2xl leading-none text-[#F4ECDE]">
              {game.players[0].vp}
            </span>
          </div>

          <div className="flex-1 flex flex-col items-center">
            <div className="w-full max-w-xs flex items-center gap-2">
              <div className="h-px flex-1 bg-gradient-to-r from-transparent to-[#D4AF6A]/65" />
              <div className="flex items-center gap-2.5 sm:gap-4 font-serif-deco font-semibold text-sm sm:text-base tracking-widest">
                {Array.from({ length: game.settings.phasesCount }, (_, i) => {
                  const ph = i + 1;
                  const isCurr = ph === game.phase;
                  const isPast = ph < game.phase;
                  return (
                    <span
                      key={ph}
                      className={
                        isCurr
                          ? 'text-[#FFF4CE] flex items-center gap-1'
                          : isPast
                            ? 'text-[#D4AF6A]/55'
                            : 'text-[#6A7482]'
                      }
                    >
                      {isCurr && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#FFE8A3] shadow-[0_0_8px_#FFE8A3]" />
                      )}
                      {ROMAN[i]}
                    </span>
                  );
                })}
              </div>
              <div className="h-px flex-1 bg-gradient-to-l from-transparent to-[#D4AF6A]/65" />
            </div>
            <div className="text-[9.5px] tracking-[0.2em] uppercase text-[#9CA6B3]">
              Раунд {game.round}/5 · {game.players[activePid].name}
            </div>
          </div>

          <div
            className={`score-pill rounded-full px-3 py-1 flex items-center gap-2 transition ${
              activePid === 1
                ? 'ring-1 ring-[#CFE1F2]/85 shadow-[0_0_16px_rgba(207,225,242,0.34)]'
                : 'opacity-75'
            }`}
          >
            <span className="font-serif-deco font-bold text-2xl leading-none text-[#F4ECDE]">
              {game.players[1].vp}
            </span>
            <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0">
              <defs>
                <radialGradient id="fullMoonG" cx="38%" cy="34%" r="65%">
                  <stop offset="0%" stopColor="#FFFDF5" />
                  <stop offset="70%" stopColor="#E6DCC6" />
                  <stop offset="100%" stopColor="#B8AB90" />
                </radialGradient>
              </defs>
              <circle cx="12" cy="12" r="8.5" fill="url(#fullMoonG)" stroke="#8C7244" strokeWidth="0.9" />
            </svg>
          </div>
        </div>

        {/* Slim secondary switcher + audio & rules controls */}
        <div className="flex items-center justify-between gap-2">
          <nav
            aria-label="Перемикач виду поля"
            className="flex-1 sm:flex-initial flex items-center p-0.5 rounded-lg bg-[#0D141F]/88 border border-[#D4AF6A]/25"
          >
            {views.map((v) => {
              const active = viewMode === v.id;
              return (
                <button
                  key={v.id}
                  onClick={() => setViewMode(v.id)}
                  className={`flex-1 sm:flex-initial flex items-center justify-center gap-1 px-2.5 sm:px-3 py-1 rounded-md text-[10.5px] font-medium transition cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#D4AF6A]/24 text-[#FFF3C4] border border-[#D4AF6A]/58'
                      : 'text-[#9FA8B3] hover:text-[#F4ECDE] border border-transparent'
                  }`}
                >
                  {v.icon}
                  <span className="sm:hidden">{v.shortLabel}</span>
                  <span className="hidden sm:inline">{v.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1">
            <button
              onClick={toggleMusic}
              className={`p-1 rounded-md border cursor-pointer transition ${
                musicEnabled
                  ? 'border-[#E7C982]/70 bg-[#D4AF6A]/20 text-[#FFF3C4]'
                  : 'border-[#D4AF6A]/25 bg-[#0D141F]/80 text-[#7F8A98] hover:text-[#CBD3DD]'
              }`}
              title={musicEnabled ? 'Вимкнути фонову музику' : 'Увімкнути фонову музику'}
            >
              <Music className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={toggleSfx}
              className={`p-1 rounded-md border cursor-pointer transition ${
                sfxEnabled
                  ? 'border-[#E7C982]/55 bg-[#0D141F]/85 text-[#ECD29B]'
                  : 'border-[#D4AF6A]/25 bg-[#0D141F]/80 text-[#7F8A98]'
              }`}
              title={sfxEnabled ? 'Вимкнути звуки дій' : 'Увімкнути звуки дій'}
            >
              {sfxEnabled ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              onClick={() => openRules('quick')}
              className="flex items-center gap-1 px-2 py-1 rounded-md border border-[#D4AF6A]/32 bg-[#0D141F]/80 hover:bg-[#1B2636] text-[#ECD29B] text-[10.5px] cursor-pointer transition"
              title="Як грати"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Правила</span>
            </button>
            <button
              onClick={() => toggleLogModal(true)}
              className="p-1 rounded-md border border-[#D4AF6A]/25 bg-[#0D141F]/80 hover:bg-[#1B2636] text-[#CBD3DD] cursor-pointer transition"
              title="Лог ходів"
            >
              <ScrollText className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={returnToLobby}
              className="p-1 rounded-md border border-[#D4AF6A]/25 bg-[#0D141F]/80 hover:bg-[#1B2636] text-[#CBD3DD] cursor-pointer transition"
              title="В меню / Лобі"
            >
              <Home className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
