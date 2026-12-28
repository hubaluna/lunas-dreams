import React, { useState } from 'react';
import { BookOpen, Dices, Music, Play, Shuffle, Star, Volume2, VolumeX } from 'lucide-react';
import { BOARD_MAPS } from '../../engine/maps';
import type { DiceMode, MapSelectionMode } from '../../engine/types';
import { useGameStore } from '../../store/useGameStore';
import { LunaCatSVG } from '../art/ArtIcons';
import { MapPreviewMini } from '../board/MapPreviewMini';

export const LobbyScreen: React.FC = () => {
  const {
    savedGameAvailable,
    musicEnabled,
    sfxEnabled,
    startNewGame,
    continueSavedGame,
    openRules,
    toggleMusic,
    toggleSfx,
  } = useGameStore();

  const [p1Name, setP1Name] = useState('Аліса');
  const [p2Name, setP2Name] = useState('Дмитро');
  const [mapMode, setMapMode] = useState<MapSelectionMode>('manual');
  const [p1Map, setP1Map] = useState(BOARD_MAPS[0].id);
  const [p2Map, setP2Map] = useState(BOARD_MAPS[1].id);
  const [activePickPlayer, setActivePickPlayer] = useState<0 | 1>(0);
  const [phasesCount, setPhasesCount] = useState<3 | 5>(5);
  const [diceMode, setDiceMode] = useState<DiceMode>('classic');

  // For Draft 3->1 mode
  const [draftPools, setDraftPools] = useState<[string[], string[]]>(() => {
    const ids = BOARD_MAPS.map((m) => m.id);
    return [ids.slice(0, 3), ids.slice(3, 6)];
  });

  const rollDraftPools = () => {
    const shuffled = [...BOARD_MAPS.map((m) => m.id)].sort(() => Math.random() - 0.5);
    setDraftPools([shuffled.slice(0, 3), shuffled.slice(3, 6)]);
    setP1Map(shuffled[0]);
    setP2Map(shuffled[3]);
  };

  const handleStart = () => {
    const chosen: [string, string] =
      mapMode === 'mirror' ? [p1Map, p1Map] : [p1Map, p2Map];
    startNewGame({
      phasesCount,
      diceMode,
      mapSelectionMode: mapMode,
      playerNames: [p1Name.trim() || 'Гравець 1', p2Name.trim() || 'Гравець 2'],
      selectedMapIds: chosen,
      seed: (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0,
    });
  };

  const visibleMaps =
    mapMode === 'draft'
      ? BOARD_MAPS.filter((m) => draftPools[activePickPlayer].includes(m.id))
      : BOARD_MAPS;

  return (
    <div className="min-h-screen celestial-bg px-3 sm:px-6 py-6 sm:py-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Hero */}
        <header className="text-center space-y-2 pt-1">
          <div className="relative w-40 h-40 sm:w-44 sm:h-44 mx-auto flex items-center justify-center">
            <div className="absolute inset-2 rounded-full border border-[#D4AF6A]/40 bg-radial from-[#F4DCA1]/16 via-[#D4AF6A]/6 to-transparent" />
            <div className="absolute inset-0 rounded-full border border-dashed border-[#D4AF6A]/22" />
            <LunaCatSVG className="relative w-32 h-28 sm:w-36 sm:h-32" glow />
          </div>
          <div className="text-[11px] uppercase tracking-[0.35em] text-[#D4AF6A]">
            Дуельна стратегія · Один планшет
          </div>
          <h1 className="font-serif-deco font-bold text-4xl sm:text-6xl tracking-wide text-[#FFF3C4] drop-shadow-[0_4px_18px_rgba(212,175,106,0.22)]">
            Сни Луни
          </h1>
          <p className="text-xs sm:text-sm text-[#A8B3C0] max-w-xl mx-auto">
            8 великих 37-гексових карт · Золотий Міст Луни · Цілі Фаз · Повний огляд столу й кожної плашки
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            {savedGameAvailable && (
              <button
                onClick={continueSavedGame}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF6A] to-[#B68D44] text-[#0B1017] font-bold text-sm cursor-pointer hover:brightness-110 shadow-[0_0_20px_rgba(212,175,106,0.35)]"
              >
                <Play className="w-4 h-4 fill-current" />
                Продовжити збережену партію
              </button>
            )}
            <button
              onClick={() => openRules('quick')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#D4AF6A]/45 bg-[#121A24] hover:bg-[#1C2838] text-[#ECD29B] font-semibold text-sm cursor-pointer transition"
            >
              <BookOpen className="w-4 h-4" />
              Інструкція: як грати
            </button>
            <button
              onClick={toggleMusic}
              className={`flex items-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition ${
                musicEnabled
                  ? 'border-[#E7C982] bg-[#D4AF6A]/22 text-[#FFF3C4]'
                  : 'border-[#D4AF6A]/30 bg-[#0D141F]/85 text-[#9FA8B3] hover:text-[#EFE7D8]'
              }`}
              title="Фонова музика"
            >
              <Music className="w-4 h-4" />
              <span>{musicEnabled ? 'Музика: вкл' : 'Музика'}</span>
            </button>
            <button
              onClick={toggleSfx}
              className={`p-2.5 rounded-xl border cursor-pointer transition ${
                sfxEnabled
                  ? 'border-[#D4AF6A]/45 bg-[#121A24] text-[#ECD29B]'
                  : 'border-[#D4AF6A]/25 bg-[#0D141F]/85 text-[#7F8A98]'
              }`}
              title={sfxEnabled ? 'Звуки: вкл' : 'Звуки: вимк'}
            >
              {sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Settings Card */}
        <section className="art-panel rounded-2xl p-4 sm:p-6 space-y-5">
          {/* Players + Quick toggles */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div className="text-xs uppercase tracking-widest text-[#D4AF6A] font-semibold">
                Гравці (на одному планшеті)
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="text-[11px] text-[#ECD29B] block mb-1">☾ Гравець 1</span>
                  <input
                    type="text"
                    value={p1Name}
                    onChange={(e) => setP1Name(e.target.value)}
                    maxLength={18}
                    className="w-full px-3 py-2 rounded-lg bg-[#0B1017] border border-[#D4AF6A]/35 text-sm text-[#EFE7D8] focus:outline-none focus:border-[#ECD29B]"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-[#CFE1F2] block mb-1">◉ Гравець 2</span>
                  <input
                    type="text"
                    value={p2Name}
                    onChange={(e) => setP2Name(e.target.value)}
                    maxLength={18}
                    className="w-full px-3 py-2 rounded-lg bg-[#0B1017] border border-[#CFE1F2]/35 text-sm text-[#EFE7D8] focus:outline-none focus:border-[#CFE1F2]"
                  />
                </label>
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-xs uppercase tracking-widest text-[#D4AF6A] font-semibold">
                Формат партії
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <span className="text-[11px] text-[#9FA8B3] block mb-1">Тривалість</span>
                  <div className="flex rounded-lg overflow-hidden border border-[#D4AF6A]/30 bg-[#0B1017]">
                    <button
                      onClick={() => setPhasesCount(5)}
                      className={`flex-1 py-2 text-xs font-semibold cursor-pointer transition ${
                        phasesCount === 5
                          ? 'bg-[#D4AF6A] text-[#0B1017]'
                          : 'text-[#CBD3DD] hover:bg-white/5'
                      }`}
                    >
                      5 фаз
                    </button>
                    <button
                      onClick={() => setPhasesCount(3)}
                      className={`flex-1 py-2 text-xs font-semibold cursor-pointer transition ${
                        phasesCount === 3
                          ? 'bg-[#D4AF6A] text-[#0B1017]'
                          : 'text-[#CBD3DD] hover:bg-white/5'
                      }`}
                    >
                      3 фази
                    </button>
                  </div>
                </div>
                <div>
                  <span className="text-[11px] text-[#9FA8B3] block mb-1 flex items-center gap-1">
                    <Dices className="w-3 h-3" /> Кубики
                  </span>
                  <div className="flex rounded-lg overflow-hidden border border-[#D4AF6A]/30 bg-[#0B1017]">
                    <button
                      onClick={() => setDiceMode('classic')}
                      className={`flex-1 py-2 text-xs font-semibold cursor-pointer transition ${
                        diceMode === 'classic'
                          ? 'bg-[#D4AF6A] text-[#0B1017]'
                          : 'text-[#CBD3DD] hover:bg-white/5'
                      }`}
                      title="2 власні кубики + спільний Кубик Затьмарення за 1 пил"
                    >
                      Класика
                    </button>
                    <button
                      onClick={() => setDiceMode('astrolabe')}
                      className={`flex-1 py-2 text-xs font-semibold cursor-pointer transition ${
                        diceMode === 'astrolabe'
                          ? 'bg-[#D4AF6A] text-[#0B1017]'
                          : 'text-[#CBD3DD] hover:bg-white/5'
                      }`}
                      title="4 спільні кубики в центрі — розбираєте по черзі"
                    >
                      Астролябія
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Map Selection Mode */}
          <div className="pt-2 border-t border-[#D4AF6A]/15 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs uppercase tracking-widest text-[#D4AF6A] font-semibold">
                Вибір карт (8 планшетів · 37 гексів кожен)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['manual', 'Вручну'],
                    ['mirror', 'Однакова обом'],
                    ['random', 'Випадкові'],
                    ['draft', 'Драфт 3→1'],
                  ] as Array<[MapSelectionMode, string]>
                ).map(([mId, lbl]) => (
                  <button
                    key={mId}
                    onClick={() => {
                      setMapMode(mId);
                      if (mId === 'draft') rollDraftPools();
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer transition ${
                      mapMode === mId
                        ? 'bg-[#D4AF6A] border-[#ECD29B] text-[#0B1017]'
                        : 'bg-[#0B1017] border-[#D4AF6A]/30 text-[#CBD3DD] hover:border-[#D4AF6A]/60'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            {mapMode === 'random' ? (
              <div className="p-6 rounded-xl bg-[#0D141E] border border-dashed border-[#D4AF6A]/35 text-center space-y-2">
                <Shuffle className="w-7 h-7 text-[#ECD29B] mx-auto" />
                <div className="text-sm font-medium text-[#EFE7D8]">
                  Обидва гравці отримають випадкові різні карти на старті партії!
                </div>
                <div className="text-xs text-[#9FA8B3]">
                  Ідеально для чесної несподіваної дуелі.
                </div>
              </div>
            ) : (
              <>
                {/* Player toggle when selecting individual maps */}
                {mapMode !== 'mirror' && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={() => setActivePickPlayer(0)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                        activePickPlayer === 0
                          ? 'bg-[#2C2414] border-[#ECD29B] text-[#ECD29B]'
                          : 'bg-[#0B1017] border-[#D4AF6A]/20 text-[#9FA8B3]'
                      }`}
                    >
                      ☾ Карта для {p1Name || 'Гравця 1'}:{' '}
                      {BOARD_MAPS.find((m) => m.id === p1Map)?.name}
                    </button>
                    <button
                      onClick={() => setActivePickPlayer(1)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                        activePickPlayer === 1
                          ? 'bg-[#19283A] border-[#CFE1F2] text-[#CFE1F2]'
                          : 'bg-[#0B1017] border-[#D4AF6A]/20 text-[#9FA8B3]'
                      }`}
                    >
                      ◉ Карта для {p2Name || 'Гравця 2'}:{' '}
                      {BOARD_MAPS.find((m) => m.id === p2Map)?.name}
                    </button>
                    {mapMode === 'draft' && (
                      <button
                        onClick={rollDraftPools}
                        className="ml-auto flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D4AF6A]/35 text-[#ECD29B] text-xs cursor-pointer hover:bg-white/5"
                      >
                        <Shuffle className="w-3.5 h-3.5" />
                        Перетасувати 3+3
                      </button>
                    )}
                  </div>
                )}

                {/* Map gallery */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {visibleMaps.map((m) => {
                    const selectedForActive =
                      mapMode === 'mirror'
                        ? p1Map === m.id
                        : activePickPlayer === 0
                          ? p1Map === m.id
                          : p2Map === m.id;
                    const chosenByP0 = p1Map === m.id;
                    const chosenByP1 = mapMode !== 'mirror' && p2Map === m.id;

                    return (
                      <button
                        key={m.id}
                        onClick={() => {
                          if (mapMode === 'mirror') {
                            setP1Map(m.id);
                            setP2Map(m.id);
                          } else if (activePickPlayer === 0) {
                            setP1Map(m.id);
                          } else {
                            setP2Map(m.id);
                          }
                        }}
                        className={`text-left rounded-xl p-2.5 border transition cursor-pointer flex flex-col gap-1.5 ${
                          selectedForActive
                            ? 'bg-[#1D2838] border-[#ECD29B] shadow-[0_0_16px_rgba(212,175,106,0.28)]'
                            : 'bg-[#0E1520] border-[#D4AF6A]/20 hover:border-[#D4AF6A]/55'
                        }`}
                      >
                        <div className="relative rounded-lg bg-[#090E14] p-1 border border-[#D4AF6A]/15">
                          <MapPreviewMini map={m} className="w-full h-28" />
                          <div className="absolute top-1.5 right-1.5 flex gap-1">
                            {chosenByP0 && (
                              <span className="px-1.5 py-0.5 rounded bg-[#D4AF6A] text-[#0B1017] text-[9px] font-bold">
                                ☾
                              </span>
                            )}
                            {chosenByP1 && (
                              <span className="px-1.5 py-0.5 rounded bg-[#CFE1F2] text-[#0B1017] text-[9px] font-bold">
                                ◉
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-start justify-between gap-1">
                          <div>
                            <div className="font-serif-deco font-bold text-base leading-tight text-[#EFE7D8]">
                              {m.name}
                            </div>
                            <div className="text-[10.5px] text-[#D4AF6A]">{m.subtitle}</div>
                          </div>
                          <div className="flex shrink-0 pt-0.5">
                            {Array.from({ length: 3 }, (_, i) => (
                              <Star
                                key={i}
                                className={`w-3 h-3 ${
                                  i < m.difficulty
                                    ? 'text-[#ECD29B] fill-[#ECD29B]'
                                    : 'text-[#3B4654]'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        <p className="text-[10.5px] text-[#9FA8B3] leading-snug">{m.tacticNote}</p>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Start CTA */}
          <div className="flex justify-center pt-2">
            <button
              onClick={handleStart}
              className="px-10 py-3.5 rounded-2xl bg-gradient-to-r from-[#E2C178] via-[#D4AF6A] to-[#B68D44] text-[#0B1017] font-serif-deco font-bold text-2xl tracking-wide shadow-[0_0_28px_rgba(212,175,106,0.4)] hover:brightness-110 active:scale-[0.99] transition cursor-pointer"
            >
              Почати партію
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
