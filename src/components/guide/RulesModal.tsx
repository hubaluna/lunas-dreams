import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  getEarlyPhaseBonus,
  HALL_DEFS,
  HALL_KINDS,
  KNOWLEDGE_DEFS,
  REGION_SIZE_POINTS,
  ZONE_LIST,
  ZONES,
} from '../../engine/catalog';
import { useGameStore } from '../../store/useGameStore';
import { ZoneIconSVG } from '../art/ArtIcons';

type Tab = 'quick' | 'turn' | 'zones' | 'knowledge' | 'scoring';

export const RulesModal: React.FC = () => {
  const { showRulesModal, rulesInitialTab, closeRules } = useGameStore();
  const [tab, setTab] = useState<Tab>(rulesInitialTab);

  React.useEffect(() => {
    setTab(rulesInitialTab);
  }, [rulesInitialTab, showRulesModal]);

  if (!showRulesModal) return null;

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: 'quick', label: 'Швидкий старт' },
    { id: 'turn', label: 'Хід і кубики' },
    { id: 'zones', label: '6 зон і Зали' },
    { id: 'knowledge', label: 'Знання (26)' },
    { id: 'scoring', label: 'Луна й Очки' },
  ];

  const passives = Object.values(KNOWLEDGE_DEFS).filter((k) => k.kind === 'passive');
  const endgames = Object.values(KNOWLEDGE_DEFS).filter((k) => k.kind === 'endgame');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5"
      onClick={closeRules}
    >
      <div
        className="art-panel art-gold-frame rounded-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#D4AF6A]/25 bg-[#0D141E]">
          <div>
            <h2 className="font-serif-deco font-bold text-2xl text-[#ECD29B]">
              Як грати · Сни Луни
            </h2>
            <p className="text-xs text-[#9FA8B3]">
              Повна інструкція: правила, комбо, усі 8 Скляних Залів і 26 Кабінетів Знань
            </p>
          </div>
          <button
            onClick={closeRules}
            className="p-2 rounded-lg border border-[#D4AF6A]/30 hover:bg-white/5 text-[#CBD3DD] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex overflow-x-auto gap-1 px-4 py-2 border-b border-[#D4AF6A]/15 bg-[#101722]">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition ${
                tab === t.id
                  ? 'bg-[#D4AF6A] text-[#0B1017]'
                  : 'text-[#CBD3DD] hover:bg-white/5'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-sm text-[#DCE2EA] leading-relaxed">
          {tab === 'quick' && (
            <>
              <div className="p-4 rounded-xl bg-[#182230]/80 border border-[#D4AF6A]/30">
                <h3 className="font-serif-deco font-bold text-lg text-[#ECD29B] mb-1">
                  Мета гри
                </h3>
                <p>
                  Збудуй найвеличніше сузірʼя на власній 37-гексовій карті за <strong>5 фаз по 5 раундів</strong> (або 3 фази у швидкому режимі), закривай кольорові регіони якомога раніше, роби ланцюжкові комбо, прикликай білу кішку <strong>Луну</strong> на свій бік Мосту й здобудь найбільше переможних очок.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#0F1620] border border-[#D4AF6A]/20">
                  <h4 className="font-semibold text-[#ECD29B] mb-1.5">4 дії за кубик</h4>
                  <ol className="list-decimal list-inside space-y-1 text-xs text-[#CBD3DD]">
                    <li><strong>Взяти плитку</strong> із сектору ринку (1–6) у свій Резерв (до 3 слотів).</li>
                    <li><strong>Побудувати плитку</strong> з Резерву на суміжний гекс того ж кольору і цифри.</li>
                    <li><strong>Продати Есенції</strong> одного типу (1–6): +2 очки за шт. і +1 монета.</li>
                    <li><strong>Зібрати пил:</strong> витрать будь-який кубик на +2 Зоряного пилу (для ±1).</li>
                  </ol>
                </div>

                <div className="p-3.5 rounded-xl bg-[#0F1620] border border-[#D4AF6A]/20">
                  <h4 className="font-semibold text-[#ECD29B] mb-1.5">Керування на планшеті</h4>
                  <ul className="space-y-1 text-xs text-[#CBD3DD]">
                    <li>• <strong>Огляд</strong> — поруч твоя карта та Загальний стіл (ідеально для планшета горизонтально).</li>
                    <li>• <strong>Загальний стіл</strong> — великий ринок, Міст Луни, Ціль фази та Затьмарений ринок.</li>
                    <li>• <strong>Моя плашка</strong> — твоя велика 37-гексова карта з підсвіткою ходів і прогнозом <code>+VP</code>.</li>
                    <li>• <strong>Суперник</strong> — повний огляд поля суперника та його комбо.</li>
                    <li>• <strong>Undo (↩)</strong> — скасує будь-яку дію до натискання «Завершити хід».</li>
                  </ul>
                </div>
              </div>
            </>
          )}

          {tab === 'turn' && (
            <div className="space-y-3 text-xs sm:text-sm">
              <div className="p-3.5 rounded-xl bg-[#0F1620] border border-[#D4AF6A]/20">
                <h4 className="font-semibold text-[#ECD29B] mb-1">Зоряний пил (✦) — зміна кубика по колу</h4>
                <p className="text-[#CBD3DD]">
                  Кожна одиниця Зоряного пилу змінює значення кубика на <strong>±1 по колу</strong> (тобто <code>6 → 1</code> і <code>1 → 6</code>). Інтерфейс сам показує, скільки пилу потрібно на клітинку або сектор (позначка <code>·1П</code>), і автоматично списує мінімум.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#0F1620] border border-[#D4AF6A]/20">
                <h4 className="font-semibold text-[#ECD29B] mb-1">Правило суміжності</h4>
                <p className="text-[#CBD3DD]">
                  Кожна нова плитка з Резерву ставиться <strong>лише поруч</strong> із уже побудованим гексом (від стартової Обсерваторії). Тип зони й цифра (з урахуванням пилу) мають збігатися.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#0F1620] border border-[#D4AF6A]/20">
                <h4 className="font-semibold text-[#ECD29B] mb-1">Затьмарений ринок (2 монети ●)</h4>
                <p className="text-[#CBD3DD]">
                  Один раз на свій хід можеш <strong>без кубика</strong> купити 1 плитку із Затьмареного ринку за 2 Місячні монети (з плиткою Знань <code>K06</code> — із будь-якого сектору 1–6).
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#0F1620] border border-[#D4AF6A]/20">
                <h4 className="font-semibold text-[#ECD29B] mb-1">Два режими кубиків</h4>
                <ul className="space-y-1 text-[#CBD3DD]">
                  <li>• <strong>Класика:</strong> кожен кидає 2 власні кубики + у центрі лежить спільний <strong>Кубик Затьмарення</strong> (один раз за раунд будь-хто може взяти його як 3-й кубик за 1 пил).</li>
                  <li>• <strong>Астролябія:</strong> у центрі лежать 4 спільні кубики — гравці розбирають по 1 кубику по черзі, що підвищує взаємодію в дуелі.</li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'zones' && (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-2.5">
                {ZONE_LIST.map((z) => {
                  const zm = ZONES[z];
                  return (
                    <div
                      key={z}
                      className="p-3 rounded-xl border flex gap-3 items-start"
                      style={{
                        backgroundColor: zm.fillDark,
                        borderColor: zm.border,
                      }}
                    >
                      <ZoneIconSVG zone={z} className="w-7 h-7 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-serif-deco font-bold text-base" style={{ color: zm.text }}>
                          {zm.name}
                        </div>
                        <p className="text-xs text-[#D3DBE4] mt-0.5">{zm.fullRule}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div>
                <h3 className="font-serif-deco font-bold text-lg text-[#ECD29B] mb-2">
                  8 типів Скляних Залів (не можна дублювати в одному регіоні без K01)
                </h3>
                <div className="grid sm:grid-cols-2 gap-2">
                  {HALL_KINDS.map((hk) => {
                    const hd = HALL_DEFS[hk];
                    return (
                      <div key={hk} className="p-2.5 rounded-lg bg-[#161E29] border border-[#B4C0CC]/30">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-xs text-[#E4EAF0]">{hd.name}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#64707D]/35 text-[#E4EAF0]">
                            {hd.shortText}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#A8B3C0] mt-1">{hd.description}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'knowledge' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-serif-deco font-bold text-lg text-[#ECD29B] mb-2">
                  Постійні правила (K01–K14)
                </h3>
                <div className="grid sm:grid-cols-2 gap-2">
                  {passives.map((k) => (
                    <div key={k.id} className="p-2.5 rounded-lg bg-[#231016] border border-[#C45A6F]/35">
                      <div className="font-semibold text-xs text-[#F3C5CE]">
                        {k.id} · {k.name}
                      </div>
                      <p className="text-[11px] text-[#D7BFC5] mt-0.5">{k.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-serif-deco font-bold text-lg text-[#ECD29B] mb-2">
                  Фінальний підрахунок (K15–K26)
                </h3>
                <div className="grid sm:grid-cols-2 gap-2">
                  {endgames.map((k) => (
                    <div key={k.id} className="p-2.5 rounded-lg bg-[#1B131A] border border-[#D4AF6A]/35">
                      <div className="font-semibold text-xs text-[#ECD29B]">
                        {k.id} · {k.name}
                      </div>
                      <p className="text-[11px] text-[#CBD3DD] mt-0.5">{k.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'scoring' && (
            <div className="space-y-4 text-xs sm:text-sm">
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#0F1620] border border-[#D4AF6A]/25">
                  <h4 className="font-serif-deco font-bold text-base text-[#ECD29B] mb-2">
                    Закриття регіону (розмір)
                  </h4>
                  <div className="grid grid-cols-3 gap-1.5 text-center">
                    {[1, 2, 3, 4, 5, 6].map((sz) => (
                      <div key={sz} className="py-1.5 rounded bg-[#182230] border border-[#D4AF6A]/20">
                        <div className="text-[10px] text-[#9FA8B3]">{sz} гекс.</div>
                        <div className="font-serif-deco font-bold text-base text-[#ECD29B]">
                          +{REGION_SIZE_POINTS[sz]}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#0F1620] border border-[#D4AF6A]/25">
                  <h4 className="font-serif-deco font-bold text-base text-[#ECD29B] mb-2">
                    Ранній бонус фази (5 фаз)
                  </h4>
                  <div className="grid grid-cols-5 gap-1 text-center">
                    {[1, 2, 3, 4, 5].map((ph) => (
                      <div key={ph} className="py-1.5 rounded bg-[#182230] border border-[#D4AF6A]/20">
                        <div className="text-[10px] text-[#9FA8B3]">{['I', 'II', 'III', 'IV', 'V'][ph - 1]}</div>
                        <div className="font-serif-deco font-bold text-base text-[#47A888]">
                          +{getEarlyPhaseBonus(ph, 5)}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] text-[#9FA8B3] mt-2">
                    У швидкому режимі (3 фази): +8 / +5 / +2. Якщо тип зони збігається з <strong>Поглядом Луни</strong> — ще <strong>+3 VP</strong>!
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#0F1620] border border-[#D4AF6A]/25">
                <h4 className="font-serif-deco font-bold text-base text-[#ECD29B] mb-1.5">
                  Золотий Міст Луни (-3 .. 0 .. +3)
                </h4>
                <p className="text-[#CBD3DD]">
                  Луна крокує на +1 до тебе за кожну побудовану <strong>Обсерваторію</strong>, Скляний Зал <strong>Маяк</strong>, обгін на <strong>Треку Ініціативи</strong> (через Озеро) і +2 за перше повне закриття будь-якого кольору. Наприкінці кожної фази володар Луни отримує:
                  <strong> ±1 → +2 VP</strong> · <strong>±2 → +4 VP і +1 пил</strong> · <strong>±3 → +6 VP + безкоштовна плитка</strong> (після чого Луна відступає на ±1).
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#0F1620] border border-[#D4AF6A]/25">
                <h4 className="font-serif-deco font-bold text-base text-[#ECD29B] mb-1.5">
                  Бонуси наприкінці партії
                </h4>
                <ul className="space-y-1 text-[#CBD3DD]">
                  <li>• <strong>Повний колір:</strong> першому <code>+5 VP</code> (і Луна +2), другому <code>+2 VP</code>.</li>
                  <li>• <strong>Сузірʼя Обсерваторій:</strong> <code>+3 VP</code> за кожну Обсерваторію, зʼєднану побудованими гексами з іншою Обсерваторією.</li>
                  <li>• <strong>Залишки:</strong> кожна непродана Есенція <code>+1</code>, кожна монета <code>+1</code>, кожні 2 пили <code>+1</code>.</li>
                  <li>• <strong>Кабінети Знань K15–K26</strong> та підсумок <strong>Цілей Фаз</strong> (+4/+5/+6/+7/+8).</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
