import React from 'react';
import {
  BookOpen,
  Columns3,
  Compass,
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
    showCoachBar,
    setViewMode,
    toggleMusic,
    toggleSfx,
    toggleCoachBar,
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
    <header className="sticky top-0 z-30 bg-[#06090E]/92 backdrop-blur-md border-b border-[#D4AF6A]/34 shadow-[0_6px_22px_rgba(0,0,0,0.65)]">
      <div className="max-w-[1680px] mx-auto px-2.5 sm:px-4 pt-2 pb-1.5 space-y-1.5">
        {/* Top luxury bar: (☾ 14) — I II •III IV V — (🌕 12) */}
        <div className="flex items-center justify-between gap-2">
          <div
            className={`score-pill rounded-full px-3 py-1 flex items-center gap-2 transition ${
              activePid === 0
                ? 'ring-1 ring-[#F7E3A8]/85 shadow-[0_0_18px_rgba(244,220,161,0.38)]'
                : 'opacity-78'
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
            <span className="font-serif-deco font-bold text-2xl leading-none text-[#F5EDDF]">
              {game.players[0].vp}
            </span>
          </div>

          <div className="flex-1 flex flex-col items-center">
            <div className="w-full max-w-xs flex items-center gap-2">
              <div className="h-px flex-1 bg-gradient-to-r from-transparent to-[#D4AF6A]/70" />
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
              <div className="h-px flex-1 bg-gradient-to-l from-transparent to-[#D4AF6A]/70" />
            </div>
            <div className="text-[9.5px] tracking-[0.2em] uppercase text-[#A4AEB9]">
              Раунд {game.round}/5 · {game.players[activePid].name}
            </div>
          </div>

          <div
            className={`score-pill rounded-full px-3 py-1 flex items-center gap-2 transition ${
              activePid === 1
                ? 'ring-1 ring-[#CFE1F2]/85 shadow-[0_0_18px_rgba(207,225,242,0.38)]'
                : 'opacity-78'
            }`}
          >
            <span className="font-serif-deco font-bold text-2xl leading-none text-[#F5EDDF]">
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

        {/* Slim secondary view switcher + audio/coach/rules controls */}
        <div className="flex items-center justify-between gap-2">
          <nav
            aria-label="Перемикач виду поля"
            className="recessed-well flex-1 sm:flex-initial flex items-center p-0.5 rounded-lg"
          >
            {views.map((v) => {
              const active = viewMode === v.id;
              return (
                <button
                  key={v.id}
                  onClick={() => setViewMode(v.id)}
                  className={`flex-1 sm:flex-initial flex items-center justify-center gap-1 px-2.5 sm:px-3 py-1 rounded-md text-[10.5px] font-medium transition cursor-pointer whitespace-nowrap ${
                    active
                      ? 'brass-button !border-b-2 font-bold'
                      : 'text-[#A4AEB9] hover:text-[#F5EDDF]'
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
              onClick={toggleCoachBar}
              className={`obsidian-button p-1.5 rounded-md cursor-pointer ${
                showCoachBar ? 'text-[#F7E3A8] !border-[#E7C982]/65' : 'text-[#7F8A98]'
              }`}
              title={showCoachBar ? 'Сховати підказки ходу' : 'Показати підказки ходу'}
            >
              <Compass className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={toggleMusic}
              className={`obsidian-button p-1.5 rounded-md cursor-pointer ${
                musicEnabled ? 'text-[#FFF3C4] !border-[#E7C982]/75' : 'text-[#7F8A98]'
              }`}
              title={musicEnabled ? 'Вимкнути фонову музику' : 'Увімкнути фонову музику'}
            >
              <Music className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={toggleSfx}
              className={`obsidian-button p-1.5 rounded-md cursor-pointer ${
                sfxEnabled ? 'text-[#ECD29B]' : 'text-[#7F8A98]'
              }`}
              title={sfxEnabled ? 'Вимкнути звуки дій' : 'Увімкнути звуки дій'}
            >
              {sfxEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => openRules('quick')}
              className="obsidian-button flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[#ECD29B] text-[10.5px] font-medium cursor-pointer"
              title="Як грати"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Правила</span>
            </button>
            <button
              onClick={() => toggleLogModal(true)}
              className="obsidian-button p-1.5 rounded-md text-[#CBD3DD] cursor-pointer"
              title="Лог ходів"
            >
              <ScrollText className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={returnToLobby}
              className="obsidian-button p-1.5 rounded-md text-[#CBD3DD] cursor-pointer"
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
