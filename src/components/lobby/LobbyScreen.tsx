import React, { useState } from 'react';
import { BookOpen, Bot, Dices, Play, Shuffle, Star, Users, Volume2, VolumeX, Music } from 'lucide-react';
import { BOARD_MAPS } from '../../engine/maps';
import type { AiDifficulty, DiceMode, MapSelectionMode } from '../../engine/types';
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
  const [aiDifficulty, setAiDifficulty] = useState<AiDifficulty>('none');
  const [mapMode, setMapMode] = useState<MapSelectionMode>('manual');
  const [p1Map, setP1Map] = useState(BOARD_MAPS[0].id);
  const [p2Map, setP2Map] = useState(BOARD_MAPS[1].id);
  const [activePickPlayer, setActivePickPlayer] = useState<0 | 1>(0);
  const [phasesCount, setPhasesCount] = useState<3 | 5>(5);
  const [diceMode, setDiceMode] = useState<DiceMode>('classic');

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
    const finalP2Name =
      aiDifficulty === 'none'
        ? p2Name.trim() || 'Гравець 2'
        : aiDifficulty === 'apprentice'
          ? 'Луна (Учень)'
          : aiDifficulty === 'astronomer'
            ? 'Луна (Астроном)'
            : 'Луна (Магістр)';

    startNewGame({
      phasesCount,
      diceMode,
      mapSelectionMode: mapMode,
      playerNames: [p1Name.trim() || 'Гравець 1', finalP2Name],
      selectedMapIds: chosen,
      seed: (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0,
      aiDifficulty,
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
            <div className="absolute inset-2 rounded-full border border-[#D4AF6A]/45 bg-radial from-[#F4DCA1]/18 via-[#D4AF6A]/6 to-transparent" />
            <div className="absolute inset-0 rounded-full border border-dashed border-[#D4AF6A]/25" />
            <LunaCatSVG className="relative w-32 h-28 sm:w-36 sm:h-32" glow />
          </div>
          <div className="text-[11px] uppercase tracking-[0.35em] text-[#E7C982]">
            Дуельна стратегія · Планшет або Соло
          </div>
          <h1 className="font-serif-deco font-bold text-4xl sm:text-6xl tracking-wide text-[#FFF4CC] drop-shadow-[0_4px_22px_rgba(212,175,106,0.28)]">
            Сни Луни
          </h1>
          <p className="text-xs sm:text-sm text-[#AAB4C1] max-w-xl mx-auto">
            8 великих 37-гексових карт · Унікальні будівлі й бонуси · Золотий Міст Луни · Цілі Фаз
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            {savedGameAvailable && (
              <button
                onClick={continueSavedGame}
                className="brass-button flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Продовжити збережену партію
              </button>
            )}
            <button
              onClick={() => openRules('quick')}
              className="obsidian-button flex items-center gap-2 px-4 py-2.5 rounded-xl text-[#F4DCA1] font-semibold text-sm cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              Інструкція: як грати
            </button>
            <button
              onClick={toggleMusic}
              className={`obsidian-button flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer ${
                musicEnabled ? '!border-[#F2D58B] text-[#FFF3C4]' : 'text-[#9FA8B3]'
              }`}
              title="Фонова музика"
            >
              <Music className="w-4 h-4" />
              <span>{musicEnabled ? 'Музика: вкл' : 'Музика'}</span>
            </button>
            <button
              onClick={toggleSfx}
              className={`obsidian-button p-2.5 rounded-xl cursor-pointer ${
                sfxEnabled ? 'text-[#ECD29B]' : 'text-[#7F8A98]'
              }`}
              title={sfxEnabled ? 'Звуки: вкл' : 'Звуки: вимк'}
            >
              {sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Settings Card */}
        <section className="plaque-panel rounded-2xl p-4 sm:p-6 space-y-5">
          {/* Play Mode: 2 Players on Tablet vs Solo AI */}
          <div className="space-y-2.5">
            <div className="text-xs uppercase tracking-widest text-[#E7C982] font-semibold">
              Режим гри
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <button
                onClick={() => setAiDifficulty('none')}
                className={`p-3 rounded-xl text-left flex items-center gap-3 cursor-pointer transition border ${
                  aiDifficulty === 'none'
                    ? 'bg-gradient-to-r from-[#2D2312] to-[#1A1A26] border-[#F4DCA1] shadow-[0_0_18px_rgba(212,175,106,0.25)]'
                    : 'recessed-well opacity-80 hover:opacity-100'
                }`}
              >
                <Users className="w-5 h-5 text-[#F4DCA1] shrink-0" />
                <div>
                  <div className="font-semibold text-sm text-[#F5EDDF]">2 гравці · Один планшет</div>
                  <div className="text-[11px] text-[#A4AEB9]">Ходите по черзі з повним оглядом обох полів</div>
                </div>
              </button>

              <button
                onClick={() => setAiDifficulty(aiDifficulty === 'none' ? 'astronomer' : aiDifficulty)}
                className={`p-3 rounded-xl text-left flex items-center gap-3 cursor-pointer transition border ${
                  aiDifficulty !== 'none'
                    ? 'bg-gradient-to-r from-[#1D273A] to-[#271B33] border-[#B489CE] shadow-[0_0_18px_rgba(180,137,206,0.25)]'
                    : 'recessed-well opacity-80 hover:opacity-100'
                }`}
              >
                <Bot className="w-5 h-5 text-[#DFC0F2] shrink-0" />
                <div>
                  <div className="font-semibold text-sm text-[#F5EDDF]">Соло · Проти Архіваріуса Луни (ШІ)</div>
                  <div className="text-[11px] text-[#A4AEB9]">Ідеально для тренування або партії самому</div>
                </div>
              </button>
            </div>

            {aiDifficulty !== 'none' && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[11px] text-[#A4AEB9]">Складність ШІ:</span>
                {(
                  [
                    ['apprentice', 'Учень'],
                    ['astronomer', 'Астроном'],
                    ['grandmaster', 'Магістр'],
                  ] as const
                ).map(([d, lbl]) => (
                  <button
                    key={d}
                    onClick={() => setAiDifficulty(d)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                      aiDifficulty === d ? 'brass-button !border-b-2' : 'obsidian-button text-[#CBD3DD]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Players + Quick toggles */}
          <div className="grid md:grid-cols-2 gap-4 pt-2 border-t border-[#D4AF6A]/18">
            <div className="space-y-3">
              <div className="text-xs uppercase tracking-widest text-[#E7C982] font-semibold">
                Імена гравців
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="text-[11px] text-[#F4DCA1] block mb-1">☾ Гравець 1</span>
                  <input
                    type="text"
                    value={p1Name}
                    onChange={(e) => setP1Name(e.target.value)}
                    maxLength={18}
                    className="recessed-well w-full px-3 py-2 rounded-lg text-sm text-[#F5EDDF] focus:outline-none focus:border-[#F7E3A8]"
                  />
                </label>
                {aiDifficulty === 'none' ? (
                  <label className="block">
                    <span className="text-[11px] text-[#CFE1F2] block mb-1">◉ Гравець 2</span>
                    <input
                      type="text"
                      value={p2Name}
                      onChange={(e) => setP2Name(e.target.value)}
                      maxLength={18}
                      className="recessed-well w-full px-3 py-2 rounded-lg text-sm text-[#F5EDDF] focus:outline-none focus:border-[#CFE1F2]"
                    />
                  </label>
                ) : (
                  <div className="flex flex-col justify-end">
                    <div className="recessed-well px-3 py-2 rounded-lg text-xs text-[#DFC0F2] border-[#B489CE]/40">
                      ◉ ШІ: Архіваріус ({aiDifficulty === 'apprentice' ? 'Учень' : aiDifficulty === 'astronomer' ? 'Астроном' : 'Магістр'})
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-xs uppercase tracking-widest text-[#E7C982] font-semibold">
                Формат партії
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <span className="text-[11px] text-[#9FA8B3] block mb-1">Тривалість</span>
                  <div className="recessed-well flex rounded-lg overflow-hidden p-0.5 gap-0.5">
                    <button
                      onClick={() => setPhasesCount(5)}
                      className={`flex-1 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition ${
                        phasesCount === 5 ? 'brass-button !border-b-2' : 'text-[#CBD3DD]'
                      }`}
                    >
                      5 фаз
                    </button>
                    <button
                      onClick={() => setPhasesCount(3)}
                      className={`flex-1 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition ${
                        phasesCount === 3 ? 'brass-button !border-b-2' : 'text-[#CBD3DD]'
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
                  <div className="recessed-well flex rounded-lg overflow-hidden p-0.5 gap-0.5">
                    <button
                      onClick={() => setDiceMode('classic')}
                      className={`flex-1 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition ${
                        diceMode === 'classic' ? 'brass-button !border-b-2' : 'text-[#CBD3DD]'
                      }`}
                    >
                      Класика
                    </button>
                    <button
                      onClick={() => setDiceMode('astrolabe')}
                      className={`flex-1 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition ${
                        diceMode === 'astrolabe' ? 'brass-button !border-b-2' : 'text-[#CBD3DD]'
                      }`}
                    >
                      Астролябія
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Map Selection Mode */}
          <div className="pt-2 border-t border-[#D4AF6A]/18 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs uppercase tracking-widest text-[#E7C982] font-semibold">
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
                    className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition ${
                      mapMode === mId ? 'brass-button !border-b-2' : 'obsidian-button text-[#CBD3DD]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            {mapMode === 'random' ? (
              <div className="recessed-well p-6 rounded-xl text-center space-y-2">
                <Shuffle className="w-7 h-7 text-[#F4DCA1] mx-auto" />
                <div className="text-sm font-medium text-[#F5EDDF]">
                  Обидва гравці отримають випадкові різні карти на старті партії!
                </div>
                <div className="text-xs text-[#9FA8B3]">
                  Ідеально для чесної несподіваної дуелі.
                </div>
              </div>
            ) : (
              <>
                {mapMode !== 'mirror' && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={() => setActivePickPlayer(0)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                        activePickPlayer === 0
                          ? 'bg-[#2C2414] border-[#F4DCA1] text-[#F4DCA1]'
                          : 'obsidian-button text-[#9FA8B3]'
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
                          : 'obsidian-button text-[#9FA8B3]'
                      }`}
                    >
                      ◉ Карта для {aiDifficulty === 'none' ? p2Name || 'Гравця 2' : 'ШІ'}:{' '}
                      {BOARD_MAPS.find((m) => m.id === p2Map)?.name}
                    </button>
                    {mapMode === 'draft' && (
                      <button
                        onClick={rollDraftPools}
                        className="obsidian-button ml-auto flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[#F4DCA1] text-xs cursor-pointer"
                      >
                        <Shuffle className="w-3.5 h-3.5" />
                        Перетасувати 3+3
                      </button>
                    )}
                  </div>
                )}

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
                            ? 'bg-gradient-to-b from-[#232F42] to-[#131B28] border-[#F4DCA1] shadow-[0_0_20px_rgba(212,175,106,0.28)]'
                            : 'recessed-well hover:border-[#D4AF6A]/60'
                        }`}
                      >
                        <div className="relative rounded-lg bg-[#070B11] p-1 border border-[#D4AF6A]/18">
                          <MapPreviewMini map={m} className="w-full h-28" />
                          <div className="absolute top-1.5 right-1.5 flex gap-1">
                            {chosenByP0 && (
                              <span className="px-1.5 py-0.5 rounded bg-[#E7C982] text-[#0B1017] text-[9px] font-bold">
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
                            <div className="font-serif-deco font-bold text-base leading-tight text-[#F5EDDF]">
                              {m.name}
                            </div>
                            <div className="text-[10.5px] text-[#E7C982]">{m.subtitle}</div>
                          </div>
                          <div className="flex shrink-0 pt-0.5">
                            {Array.from({ length: 3 }, (_, i) => (
                              <Star
                                key={i}
                                className={`w-3 h-3 ${
                                  i < m.difficulty
                                    ? 'text-[#F4DCA1] fill-[#F4DCA1]'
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

          <div className="flex justify-center pt-2">
            <button
              onClick={handleStart}
              className="brass-button px-12 py-3.5 rounded-2xl font-serif-deco font-bold text-2xl tracking-wide cursor-pointer"
            >
              Почати партію
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
