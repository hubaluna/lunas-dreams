import React, { useState } from 'react';
import { Award, Search, Sparkles, X } from 'lucide-react';
import {
  FLORA_META,
  getEarlyPhaseBonus,
  HALL_DEFS,
  HALL_KINDS,
  KNOWLEDGE_DEFS,
  REGION_SIZE_POINTS,
  ZONE_LIST,
  ZONES,
} from '../../engine/catalog';
import type { FloraKind, Tile } from '../../engine/types';
import { useGameStore } from '../../store/useGameStore';
import {
  DieFaceSVG,
  EssenceGemSVG,
  HexTileButton,
  LunaCatSVG,
  MoonCoinSVG,
  StarDustSVG,
} from '../art/ArtIcons';

type Tab = 'quick' | 'buildings' | 'dice' | 'knowledge' | 'scoring';

export const RulesModal: React.FC = () => {
  const { showRulesModal, rulesInitialTab, closeRules } = useGameStore();
  const [tab, setTab] = useState<Tab>(rulesInitialTab);
  const [kFilter, setKFilter] = useState<'all' | 'passive' | 'endgame'>('all');
  const [kQuery, setKQuery] = useState('');

  React.useEffect(() => {
    setTab(rulesInitialTab);
  }, [rulesInitialTab, showRulesModal]);

  if (!showRulesModal) return null;

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: 'quick', label: '1. Перший хід' },
    { id: 'buildings', label: '2. Будівлі й бонуси' },
    { id: 'dice', label: '3. Кубики, Пил і Ринок' },
    { id: 'knowledge', label: '4. Знання (26)' },
    { id: 'scoring', label: '5. Луна й Очки' },
  ];

  const allKnowledge = Object.values(KNOWLEDGE_DEFS).filter((k) => {
    if (kFilter !== 'all' && k.kind !== kFilter) return false;
    if (kQuery.trim()) {
      const q = kQuery.toLowerCase();
      return (
        k.name.toLowerCase().includes(q) ||
        k.description.toLowerCase().includes(q) ||
        k.microBadge.toLowerCase().includes(q) ||
        k.id.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const floraList: FloraKind[] = ['orchid', 'owl', 'butterfly', 'stag'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-2.5 sm:p-5"
      onClick={closeRules}
    >
      <div
        className="plaque-panel art-gold-frame rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-[#D4AF6A]/30 bg-gradient-to-b from-[#1A2434] to-[#0C121B]">
          <div className="flex items-center gap-3">
            <LunaCatSVG className="w-11 h-10 hidden sm:block" glow={false} />
            <div>
              <h2 className="font-serif-deco font-bold text-2xl sm:text-3xl text-[#F7E3A8] leading-none">
                Повна інструкція · Сни Луни
              </h2>
              <p className="text-[11px] sm:text-xs text-[#A4AEB9] mt-0.5">
                Зрозумілі правила з ілюстраціями кожної будівлі, прикладами комбо й таблицею очок
              </p>
            </div>
          </div>
          <button
            onClick={closeRules}
            className="obsidian-button p-2 rounded-lg text-[#CBD3DD] cursor-pointer"
            title="Закрити"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex overflow-x-auto gap-1.5 px-3 sm:px-5 py-2 border-b border-[#D4AF6A]/20 bg-[#090E16]">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition ${
                tab === t.id ? 'brass-button !border-b-2' : 'obsidian-button text-[#CBD3DD]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-sm text-[#E0E6EE] leading-relaxed">
          {/* TAB 1: First Turn in 60 seconds */}
          {tab === 'quick' && (
            <>
              <div className="recessed-well rounded-2xl p-4 border-[#E7C982]/35 space-y-1.5">
                <h3 className="font-serif-deco font-bold text-xl text-[#F7E3A8]">
                  Мета гри
                </h3>
                <p className="text-xs sm:text-sm text-[#D6DCE5]">
                  За <strong>5 фаз по 5 раундів</strong> (або 3 фази у швидкому режимі) забудовуй власну
                  <strong> 37-гексову мармурову карту</strong>, закривай кольорові регіони якомога раніше,
                  комбінуй унікальні бонуси будівель, прикликай білу кішку <strong>Луну</strong> на свій бік
                  Золотого Мосту та набери найбільше очок (<strong>VP</strong>).
                </p>
              </div>

              {/* Visual 4-Step Turn Flow */}
              <div>
                <h4 className="font-serif-deco font-bold text-lg text-[#ECD29B] mb-2.5">
                  Як проходить кожен твій хід (4 прості кроки)
                </h4>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  <div className="recessed-well rounded-xl p-3 flex flex-col items-center text-center gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#D4AF6A]/20 text-[#F7E3A8] border border-[#D4AF6A]/45">
                      КРОК 1
                    </span>
                    <div className="flex items-center gap-1.5">
                      <DieFaceSVG value={2} size={36} selected />
                      <DieFaceSVG value={5} size={36} />
                    </div>
                    <div className="text-xs font-semibold text-[#F5EDDF]">Обери кубик</div>
                    <p className="text-[11px] text-[#A4AEB9]">
                      Зазвичай маєш 2 кубики на раунд. Кожен дає 1 дію.
                    </p>
                  </div>

                  <div className="recessed-well rounded-xl p-3 flex flex-col items-center text-center gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#D4AF6A]/20 text-[#F7E3A8] border border-[#D4AF6A]/45">
                      КРОК 2
                    </span>
                    <HexTileButton
                      tile={{ id: 'demo_o', zone: 'observatory' }}
                      size="sm"
                      badgeText="2"
                      highlighted
                    />
                    <div className="text-xs font-semibold text-[#F5EDDF]">Візьми плитку</div>
                    <p className="text-[11px] text-[#A4AEB9]">
                      Натисни на плитку в секторі, що збігається з цифрою кубика (у Резерв, до 3 шт.).
                    </p>
                  </div>

                  <div className="recessed-well rounded-xl p-3 flex flex-col items-center text-center gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#D4AF6A]/20 text-[#F7E3A8] border border-[#D4AF6A]/45">
                      КРОК 3
                    </span>
                    <HexTileButton
                      tile={{ id: 'demo_h', zone: 'hall', hallKind: 'lighthouse' }}
                      size="sm"
                      selected
                    />
                    <div className="text-xs font-semibold text-[#F5EDDF]">Побудуй на карті</div>
                    <p className="text-[11px] text-[#A4AEB9]">
                      Постав поруч із уже збудованим гексом того ж <strong>кольору й цифри</strong>. Двічі тапни!
                    </p>
                  </div>

                  <div className="recessed-well rounded-xl p-3 flex flex-col items-center text-center gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#D4AF6A]/20 text-[#F7E3A8] border border-[#D4AF6A]/45">
                      КРОК 4
                    </span>
                    <div className="flex items-center gap-2 py-2">
                      <StarDustSVG size={24} />
                      <MoonCoinSVG size={24} />
                      <EssenceGemSVG value={4} size={22} />
                    </div>
                    <div className="text-xs font-semibold text-[#F5EDDF]">Або ресурси</div>
                    <p className="text-[11px] text-[#A4AEB9]">
                      Продай Есенції (+2 VP/шт. і +1●) або візьми +2 Зоряного пилу (для ±1).
                    </p>
                  </div>
                </div>
              </div>

              {/* Worked example */}
              <div className="p-4 rounded-xl bg-[#112028]/75 border border-[#59C9A2]/40 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#7ADBB8]">
                  <Sparkles className="w-3.5 h-3.5" />
                  Живий приклад ходу
                </div>
                <p className="text-xs sm:text-sm text-[#DCEAE5]">
                  Твої кубики — <strong>2</strong> і <strong>5</strong>. У тебе є <strong>1 Зоряний пил</strong>.
                  Кубиком <strong>2</strong> ти береш <em>Обсерваторію</em> із сектору 2 у Резерв. Потім витрачаєш
                  1 пил, щоб змінити кубик <strong>5 → 4</strong>, і будуєш ту Обсерваторію на суміжну золоту
                  клітинку «4». Обсерваторія миттєво дає <strong>бонусну вільну дію (1–6)</strong> і кликaє
                  <strong> Луну на +1 крок</strong> до тебе!
                </p>
              </div>

              {/* UI Legend */}
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="recessed-well rounded-xl p-3.5 space-y-1.5">
                  <div className="font-semibold text-[#F4DCA1]">Що означають значки на екрані</div>
                  <ul className="space-y-1 text-[#CBD3DD]">
                    <li>• <strong>Золоте мерехтіння гекса</strong> — сюди можна поставити вибрану плитку прямо зараз.</li>
                    <li>• <strong>Бейдж <code>+14 ·1✦</code></strong> — принесе +14 очок і спише 1 Зоряний пил.</li>
                    <li>• <strong>Золоті лінії між Обсерваторіями</strong> — активне сузірʼя (+3 VP за кожну в фіналі!).</li>
                    <li>• <strong>Верхня лінія <code>I II •III IV V</code></strong> — поточна фаза та раунд (1–5).</li>
                  </ul>
                </div>
                <div className="recessed-well rounded-xl p-3.5 space-y-1.5">
                  <div className="font-semibold text-[#F4DCA1]">Зручні фішки інтерфейсу</div>
                  <ul className="space-y-1 text-[#CBD3DD]">
                    <li>• <strong>Огляд / Стіл / Моя / Суп.</strong> — миттєве перемикання між загальним столом і великими картами.</li>
                    <li>• <strong>Розумний тап по гексу</strong> — натисни прямо на порожню клітинку, і гра сама підбере потрібну плитку з Резерву.</li>
                    <li>• <strong>Undo (↩)</strong> — безкоштовний відкат будь-якого кроку до натискання «Хід →».</li>
                    <li>• <strong>Лупа (🔍)</strong> — збільшення карти на планшеті чи телефоні (1.35×).</li>
                  </ul>
                </div>
              </div>
            </>
          )}

          {/* TAB 2: All Unique Buildings & Bonuses */}
          {tab === 'buildings' && (
            <div className="space-y-5">
              <div>
                <h3 className="font-serif-deco font-bold text-xl text-[#F7E3A8] mb-2">
                  6 типів зон на карті
                </h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {ZONE_LIST.map((z) => {
                    const zm = ZONES[z];
                    const sampleTile: Tile =
                      z === 'hall'
                        ? { id: `ex_${z}`, zone: z, hallKind: 'chest' }
                        : z === 'greenhouse'
                          ? { id: `ex_${z}`, zone: z, floraKind: 'orchid', floraCount: 3 }
                          : z === 'knowledge'
                            ? { id: `ex_${z}`, zone: z, knowledgeId: 'K01' }
                            : { id: `ex_${z}`, zone: z };
                    return (
                      <div
                        key={z}
                        className="recessed-well rounded-xl p-3 flex items-center gap-3"
                        style={{ borderColor: `${zm.border}66` }}
                      >
                        <HexTileButton tile={sampleTile} size="sm" />
                        <div className="min-w-0">
                          <div className="font-serif-deco font-bold text-base" style={{ color: zm.text }}>
                            {zm.name}
                          </div>
                          <p className="text-[11px] text-[#C8D1DC] leading-snug">{zm.fullRule}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-serif-deco font-bold text-xl text-[#F7E3A8] mb-1">
                  8 унікальних Скляних Залів (різна архітектура — різні бонуси)
                </h3>
                <p className="text-xs text-[#A4AEB9] mb-2.5">
                  Важливо: у межах одного срібного регіону не можна будувати два однакові типи Залів (окрім випадку, коли маєш <em>Дзеркало Симетрії K01</em>).
                </p>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {HALL_KINDS.map((hk) => {
                    const hd = HALL_DEFS[hk];
                    return (
                      <div
                        key={hk}
                        className="recessed-well rounded-xl p-2.5 flex items-center gap-3 border-[#C5D1DD]/28"
                      >
                        <HexTileButton
                          tile={{ id: `hall_ex_${hk}`, zone: 'hall', hallKind: hk }}
                          size="sm"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-serif-deco font-bold text-base text-[#F0F5FA]">
                              {hd.name}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#616D7A]/40 text-[#E6EEF5] font-medium">
                              {hd.shortText}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#B0BAC6] mt-0.5 leading-snug">
                            {hd.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-serif-deco font-bold text-xl text-[#F7E3A8] mb-1">
                  4 види Оранжерей (комбо однакових видів)
                </h3>
                <p className="text-xs text-[#A4AEB9] mb-2.5">
                  Коли ставиш нову Оранжерею, рахуєш <strong>її екземпляри + усі плитки цього ж виду в тому самому зеленому регіоні</strong>.
                  Приклад: у регіоні вже є <em>Сова ×3</em>; ти додаєш <em>Сова ×4</em> → миттєво отримуєш <strong>3 + 4 = +7 VP!</strong>
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {floraList.map((fk) => (
                    <div
                      key={fk}
                      className="recessed-well rounded-xl p-2.5 flex flex-col items-center text-center gap-1.5 border-[#59C9A2]/35"
                    >
                      <HexTileButton
                        tile={{ id: `fl_ex_${fk}`, zone: 'greenhouse', floraKind: fk, floraCount: 3 }}
                        size="sm"
                      />
                      <span
                        className="font-serif-deco font-bold text-base"
                        style={{ color: FLORA_META[fk].color }}
                      >
                        {FLORA_META[fk].name}
                      </span>
                      <span className="text-[10px] text-[#A4AEB9]">Бувають ×2, ×3, ×4</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Dice, Star Dust, Market */}
          {tab === 'dice' && (
            <div className="space-y-3 text-xs sm:text-sm">
              <div className="recessed-well rounded-xl p-4 space-y-2">
                <div className="flex items-center gap-2 font-serif-deco font-bold text-lg text-[#F7E3A8]">
                  <StarDustSVG size={20} />
                  Зоряний пил — зміна кубика по колу (6 ↔ 1)
                </div>
                <p className="text-[#D2DAE4]">
                  1 одиниця пилу змінює значення кубика на <strong>±1 по колу</strong>. Тобто з кубика <strong>6</strong>
                  можна за 1 пил зробити <strong>1</strong> (а з <strong>1</strong> — <strong>6</strong>!).
                  Гра автоматично рахує найменшу витрату пилу й показує її на плитках та клітинках.
                </p>
                <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
                  {[5, 6, 1, 2].map((v, i) => (
                    <React.Fragment key={v}>
                      <DieFaceSVG value={v as 1 | 2 | 5 | 6} size={38} selected={v === 6 || v === 1} />
                      {i < 3 && (
                        <span className="text-[11px] font-bold text-[#D7B2F0]">↔ 1✦</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="recessed-well rounded-xl p-4 space-y-1.5">
                  <div className="flex items-center gap-2 font-serif-deco font-bold text-lg text-[#F7E3A8]">
                    <MoonCoinSVG size={20} />
                    Затьмарений ринок
                  </div>
                  <p className="text-[#CBD3DD] text-xs">
                    <strong>1 раз на свій хід</strong> можеш витратити <strong>2 Місячні монети</strong>,
                    щоб забрати 1 плитку із Затьмареного ринку <strong>без витрати кубика</strong>. Монети
                    приносять Майстерні (в кінці кожної фази), продаж Есенцій (+1 монета) та Скляний Зал «Скарбниця» (+2 монети).
                  </p>
                </div>

                <div className="recessed-well rounded-xl p-4 space-y-1.5">
                  <div className="flex items-center gap-2 font-serif-deco font-bold text-lg text-[#8AD5FC]">
                    <EssenceGemSVG value={3} size={20} />
                    Зоряні Есенції та Озеро Снів
                  </div>
                  <p className="text-[#CBD3DD] text-xs">
                    Щораунду 1 нова Есенція падає в сектор Загального столу. Коли будуєш <strong>Озеро Снів</strong>,
                    забираєш <strong>усі Есенції з будь-якого 1 сектору</strong> й перехоплюєш першість ходу.
                    Продаж усіх Есенцій одного виду (1–6) дає <strong>+2 VP за шт.</strong> + <strong>1 монету</strong>.
                  </p>
                </div>
              </div>

              <div className="recessed-well rounded-xl p-4 space-y-1.5">
                <h4 className="font-serif-deco font-bold text-lg text-[#F7E3A8]">
                  Два режими кубиків (обирається у Лобі)
                </h4>
                <ul className="space-y-1 text-xs text-[#CBD3DD]">
                  <li>• <strong>Класика:</strong> кожен кидає 2 власні кубики. В центрі лежить <strong>Кубик Затьмарення</strong> — раз на раунд будь-хто може взяти його як бонусний 3-й кубик за 1 Зоряний пил!</li>
                  <li>• <strong>Астролябія:</strong> у центрі лежать 4 спільні кубики. Гравці розбирають по 1 кубику по черзі — висока напруга в дуелі.</li>
                </ul>
              </div>
            </div>
          )}

          {/* TAB 4: Searchable 26 Knowledge Catalog */}
          {tab === 'knowledge' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  {(
                    [
                      ['all', 'Усі (26)'],
                      ['passive', 'Постійні (14)'],
                      ['endgame', 'Фінальні (12)'],
                    ] as const
                  ).map(([id, lbl]) => (
                    <button
                      key={id}
                      onClick={() => setKFilter(id)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                        kFilter === id ? 'brass-button !border-b-2' : 'obsidian-button text-[#CBD3DD]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                <div className="relative flex-1 min-w-[180px] max-w-xs">
                  <Search className="w-3.5 h-3.5 text-[#8E99A8] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={kQuery}
                    onChange={(e) => setKQuery(e.target.value)}
                    placeholder="Пошук бонусу (напр. пил, маяк)..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#06090E] border border-[#D4AF6A]/35 text-xs text-[#F5EDDF] focus:outline-none focus:border-[#F7E3A8]"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5">
                {allKnowledge.map((k) => (
                  <div
                    key={k.id}
                    className={`recessed-well rounded-xl p-2.5 flex items-center gap-3 ${
                      k.kind === 'endgame' ? '!border-[#E3B76D]/38' : '!border-[#DA6F84]/38'
                    }`}
                  >
                    <HexTileButton
                      tile={{ id: `k_ex_${k.id}`, zone: 'knowledge', knowledgeId: k.id }}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-serif-deco font-bold text-base text-[#F5EDDF]">
                          {k.name}
                        </span>
                        <span className="text-[9.5px] px-1.5 py-0.5 rounded-full bg-[#6F2030]/60 border border-[#DA6F84]/50 text-[#FCE3E8] font-semibold">
                          {k.kind === 'passive' ? 'Постійне' : 'Фінал'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#BFC8D3] mt-0.5 leading-snug">
                        {k.description}
                      </p>
                    </div>
                  </div>
                ))}
                {allKnowledge.length === 0 && (
                  <div className="col-span-2 text-center py-6 text-xs text-[#8E99A8]">
                    За запитом нічого не знайдено.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: Scoring, Luna & Tips */}
          {tab === 'scoring' && (
            <div className="space-y-4 text-xs sm:text-sm">
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="recessed-well rounded-xl p-4">
                  <h4 className="font-serif-deco font-bold text-lg text-[#F7E3A8] mb-2">
                    Закриття регіону (за розмір)
                  </h4>
                  <div className="grid grid-cols-3 gap-1.5 text-center">
                    {[1, 2, 3, 4, 5, 6].map((sz) => (
                      <div key={sz} className="py-1.5 rounded-lg bg-[#141D2B] border border-[#D4AF6A]/28">
                        <div className="text-[10px] text-[#9FA8B3]">{sz} гекс.</div>
                        <div className="font-serif-deco font-bold text-lg text-[#F7E3A8]">
                          +{REGION_SIZE_POINTS[sz]}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="recessed-well rounded-xl p-4">
                  <h4 className="font-serif-deco font-bold text-lg text-[#F7E3A8] mb-2">
                    Ранній бонус фази (5 фаз)
                  </h4>
                  <div className="grid grid-cols-5 gap-1 text-center">
                    {[1, 2, 3, 4, 5].map((ph) => (
                      <div key={ph} className="py-1.5 rounded-lg bg-[#141D2B] border border-[#59C9A2]/30">
                        <div className="text-[10px] text-[#9FA8B3]">
                          {['I', 'II', 'III', 'IV', 'V'][ph - 1]}
                        </div>
                        <div className="font-serif-deco font-bold text-lg text-[#59C9A2]">
                          +{getEarlyPhaseBonus(ph, 5)}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] text-[#A4AEB9] mt-2">
                    У швидкій партії (3 фази): <strong>+8 / +5 / +2</strong>. Якщо колір регіону збігається з
                    <strong> Поглядом Луни</strong> — ще <strong>+3 VP</strong>!
                  </p>
                </div>
              </div>

              <div className="recessed-well rounded-xl p-4 space-y-1.5">
                <div className="flex items-center gap-2 font-serif-deco font-bold text-lg text-[#F7E3A8]">
                  <Award className="w-5 h-5" />
                  Золотий Міст Луни (-3 .. 0 .. +3)
                </div>
                <p className="text-[#CBD3DD] text-xs sm:text-sm">
                  Біла кішка Луна крокує на <strong>+1</strong> до тебе за кожну побудовану <strong>Обсерваторію</strong>,
                  Скляний Зал <strong>Маяк</strong>, обгін на <strong>Треку Ініціативи</strong> (через Озеро) і на
                  <strong> +2</strong> за перше повне закриття кольору. В кінці кожної фази володар Луни отримує:
                  <br />• <strong>±1:</strong> +2 VP · <strong>±2:</strong> +4 VP і +1✦ ·{' '}
                  <strong>±3:</strong> +6 VP + 1 безкоштовна плитка з нового ринку (після цього Луна повертається на ±1).
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="recessed-well rounded-xl p-4 space-y-1">
                  <h4 className="font-serif-deco font-bold text-base text-[#F7E3A8]">
                    Фінальні джерела очок
                  </h4>
                  <ul className="space-y-1 text-[#CBD3DD]">
                    <li>• <strong>Повний колір:</strong> 1-му <code>+5 VP</code> (Луна +2), 2-му <code>+2 VP</code>.</li>
                    <li>• <strong>Сузірʼя Обсерваторій:</strong> <code>+3 VP</code> за кожну зʼєднану Обсерваторію.</li>
                    <li>• <strong>Цілі Фаз:</strong> +4 / +5 / +6 / +7 / +8 VP (при нічиїй ділиться навпіл).</li>
                    <li>• <strong>Залишки:</strong> Есенція <code>+1</code>, монета <code>+1</code>, кожні 2 пили <code>+1</code>.</li>
                  </ul>
                </div>

                <div className="recessed-well rounded-xl p-4 space-y-1">
                  <h4 className="font-serif-deco font-bold text-base text-[#59C9A2]">
                    5 порад для перемоги
                  </h4>
                  <ul className="space-y-1 text-[#CBD3DD]">
                    <li>1. У Фазах I–II закривай <strong>малі регіони (1–2 гекси)</strong> — це легкі +11..+13 VP!</li>
                    <li>2. Збудуй <strong>1–2 Майстерні</strong> рано — вони оплатять Затьмарений ринок до кінця гри.</li>
                    <li>3. Не забувай <strong>поєднувати Обсерваторії</strong> ланцюжком гексів.</li>
                    <li>4. Збирай <strong>один вид флори</strong> у великих Оранжереях — це найбільший ривок очок.</li>
                    <li>5. Тримай <strong>1–2 пили в запасі</strong>, щоб завжди мати гнучкість у потрібний момент.</li>
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
