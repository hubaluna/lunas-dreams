import React from 'react';
import { Award, X } from 'lucide-react';
import { describeTile, ZONES } from '../../engine/catalog';
import { getMapById } from '../../engine/maps';
import type { GameState, ScoreBreakdown } from '../../engine/types';
import { useGameStore } from '../../store/useGameStore';
import { LunaCatSVG, TileChipContent } from '../art/ArtIcons';

export const TileInspectorModal: React.FC = () => {
  const { inspectedTile, inspectTile } = useGameStore();
  if (!inspectedTile) return null;

  const info = describeTile(inspectedTile);
  const zm = ZONES[inspectedTile.zone];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={() => inspectTile(null)}
    >
      <div
        className="art-panel rounded-2xl max-w-sm w-full p-5 space-y-3"
        style={{ borderColor: zm.border }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-14 h-14 rounded-xl border flex items-center justify-center shrink-0"
              style={{
                background: `linear-gradient(165deg, ${zm.fill}, ${zm.fillDark})`,
                borderColor: zm.border,
              }}
            >
              <TileChipContent tile={inspectedTile} />
            </div>
            <div>
              <h3 className="font-serif-deco font-bold text-xl text-[#EFE7D8]">{info.title}</h3>
              <div className="text-xs text-[#9FA8B3]">{info.subtitle}</div>
            </div>
          </div>
          <button
            onClick={() => inspectTile(null)}
            className="p-1 rounded-lg hover:bg-white/10 text-[#9FA8B3] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          className="inline-block text-xs font-semibold px-2.5 py-1 rounded-full border"
          style={{
            backgroundColor: zm.fillDark,
            borderColor: zm.border,
            color: zm.text,
          }}
        >
          {info.badge}
        </div>
        <p className="text-sm text-[#DCE2EA] leading-relaxed">{info.description}</p>
      </div>
    </div>
  );
};

export const ReplaceReserveModal: React.FC<{ game: GameState }> = ({ game }) => {
  const { replaceSlotPrompt, closeReplacePrompt, dispatch, selectedDieId } = useGameStore();
  if (!replaceSlotPrompt) return null;

  const activePid = game.turnOrder[game.activePlayerIndex];
  const player = game.players[activePid];

  const handlePickSlot = (slotIdx: number) => {
    const a = replaceSlotPrompt.action;
    if (a.kind === 'draft') {
      const die = player.dice.find((d) => d.id === (a.dieId || selectedDieId)) ??
        game.astrolabeDice.find((d) => d.id === (a.dieId || selectedDieId));
      const delta = die ? ((a.sector - die.value + 9) % 6) - 3 : 0;
      dispatch({
        type: 'DRAFT_TILE',
        dieId: a.dieId,
        sector: a.sector as 1 | 2 | 3 | 4 | 5 | 6,
        tileId: a.tileId,
        dustDelta: delta,
        replaceSlot: slotIdx,
        useFreeBonusId: a.useFreeBonusId,
      });
    } else if (a.kind === 'eclipse') {
      dispatch({
        type: 'BUY_ECLIPSE_TILE',
        tileId: a.tileId,
        fromSector: a.fromSector as 1 | 2 | 3 | 4 | 5 | 6 | undefined,
        replaceSlot: slotIdx,
      });
    } else if (a.kind === 'lunaFree') {
      dispatch({
        type: 'LUNA_FREE_DRAFT',
        bonusId: a.bonusId,
        sector: a.sector as 1 | 2 | 3 | 4 | 5 | 6,
        tileId: a.tileId,
        replaceSlot: slotIdx,
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={closeReplacePrompt}
    >
      <div
        className="art-panel art-gold-frame rounded-2xl max-w-md w-full p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <h3 className="font-serif-deco font-bold text-xl text-[#ECD29B]">
            Резерв заповнено (3/3)
          </h3>
          <p className="text-xs text-[#9FA8B3]">
            Оберіть слот, плитку з якого замінити новою:
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {player.reserve.map((t, idx) => {
            if (!t) return null;
            const zm = ZONES[t.zone];
            return (
              <button
                key={idx}
                onClick={() => handlePickSlot(idx)}
                className="p-2.5 rounded-xl border flex flex-col items-center gap-1 hover:scale-105 transition cursor-pointer"
                style={{
                  background: `linear-gradient(165deg, ${zm.fill}, ${zm.fillDark})`,
                  borderColor: zm.border,
                }}
              >
                <TileChipContent tile={t} />
                <span className="text-[10px] text-[#ECD29B]">Замінити</span>
              </button>
            );
          })}
        </div>
        <button
          onClick={closeReplacePrompt}
          className="w-full py-2 rounded-lg border border-[#9FA8B3]/40 text-xs text-[#CBD3DD] cursor-pointer"
        >
          Скасувати
        </button>
      </div>
    </div>
  );
};

export const LogModal: React.FC<{ game: GameState }> = ({ game }) => {
  const { showLogModal, toggleLogModal } = useGameStore();
  if (!showLogModal) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={() => toggleLogModal(false)}
    >
      <div
        className="art-panel rounded-2xl max-w-lg w-full max-h-[75vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#D4AF6A]/20">
          <h3 className="font-serif-deco font-bold text-xl text-[#ECD29B]">Хроніка партії</h3>
          <button
            onClick={() => toggleLogModal(false)}
            className="p-1 rounded hover:bg-white/10 text-[#9FA8B3] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {[...game.historyLog].reverse().map((e) => (
            <div
              key={e.id}
              className="flex items-start justify-between gap-2 text-xs px-2.5 py-1.5 rounded-lg bg-[#0E141E] border border-[#D4AF6A]/10"
            >
              <div>
                <span className="text-[10px] text-[#8C98A7] mr-1.5">
                  Ф{e.phase}·Р{e.round}
                </span>
                {e.playerId !== null && (
                  <span
                    className={`font-semibold mr-1 ${
                      e.playerId === 0 ? 'text-[#ECD29B]' : 'text-[#CFE1F2]'
                    }`}
                  >
                    {e.playerId === 0 ? '☾' : '◉'} {game.players[e.playerId].name}:
                  </span>
                )}
                <span className="text-[#DCE2EA]">{e.text}</span>
              </div>
              {e.deltaVp !== undefined && e.deltaVp > 0 && (
                <span className="font-bold text-[#47A888] shrink-0">+{e.deltaVp}</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const PassTurnBanner: React.FC = () => {
  const { passBannerPlayer, dismissPassBanner } = useGameStore();
  if (!passBannerPlayer) return null;

  return (
    <div
      className="fixed inset-x-0 top-16 z-40 flex justify-center px-4 pointer-events-none"
    >
      <div
        onClick={dismissPassBanner}
        className="pointer-events-auto cursor-pointer flex items-center gap-3 px-4 py-2 rounded-full bg-[#182230]/95 border border-[#ECD29B] shadow-[0_6px_28px_rgba(0,0,0,0.65)]"
      >
        <LunaCatSVG className="w-7 h-7" glow={false} />
        <span className="text-xs sm:text-sm text-[#EFE7D8]">
          Передайте планшет: <strong className="text-[#ECD29B]">{passBannerPlayer}</strong>
        </span>
      </div>
    </div>
  );
};

const SCORE_ROWS: Array<{ key: keyof ScoreBreakdown; label: string }> = [
  { key: 'regions', label: 'Розмір закритих регіонів' },
  { key: 'earlyBonus', label: 'Ранні бонуси фаз' },
  { key: 'lunaFocus', label: 'Погляд Луни (+3)' },
  { key: 'flora', label: 'Флора в Оранжереях' },
  { key: 'essencesSold', label: 'Продані Есенції' },
  { key: 'colorBonuses', label: 'Повний колір' },
  { key: 'lighthouse', label: 'Маяки (+4)' },
  { key: 'phaseGoals', label: 'Цілі Фаз' },
  { key: 'lunaBridge', label: 'Золотий Міст Луни' },
  { key: 'constellations', label: 'Сузірʼя Обсерваторій' },
  { key: 'endgameKnowledge', label: 'Кабінети Знань (фінал)' },
  { key: 'leftovers', label: 'Залишки (Ес. / Мон. / Пил)' },
];

export const FinalScoreModal: React.FC<{ game: GameState }> = ({ game }) => {
  const { startNewGame, returnToLobby } = useGameStore();
  if (game.status !== 'finished' || !game.scoreBreakdown) return null;

  const [b0, b1] = game.scoreBreakdown;
  const winnerText =
    game.winner === 'tie'
      ? 'Нічия під зорями!'
      : `Переможець: ${game.players[game.winner ?? 0].name}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3">
      <div className="art-panel art-gold-frame rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="p-5 text-center border-b border-[#D4AF6A]/25 bg-gradient-to-b from-[#1D2838] to-[#101722]">
          <LunaCatSVG className="w-16 h-14 mx-auto mb-1" />
          <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-[#ECD29B]">
            <Award className="w-4 h-4" />
            Партію завершено
          </div>
          <h2 className="font-serif-deco font-bold text-3xl text-[#FFF3C4] mt-1">{winnerText}</h2>
          <div className="text-xs text-[#9FA8B3] mt-1">
            {getMapById(game.players[0].mapId).name} vs {getMapById(game.players[1].mapId).name}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <table className="w-full text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#D4AF6A]/25 text-[#9FA8B3]">
                <th className="text-left py-2">Категорія</th>
                <th className="text-right py-2 text-[#ECD29B]">☾ {game.players[0].name}</th>
                <th className="text-right py-2 text-[#CFE1F2]">◉ {game.players[1].name}</th>
              </tr>
            </thead>
            <tbody>
              {SCORE_ROWS.map((row) => (
                <tr key={row.key} className="border-b border-white/5">
                  <td className="py-1.5 text-[#CBD3DD]">{row.label}</td>
                  <td className="py-1.5 text-right font-medium text-[#EFE7D8]">{b0[row.key]}</td>
                  <td className="py-1.5 text-right font-medium text-[#EFE7D8]">{b1[row.key]}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-[#D4AF6A]/50 font-serif-deco font-bold text-xl">
                <td className="py-2.5 text-[#ECD29B]">Разом</td>
                <td className="py-2.5 text-right text-[#ECD29B]">{b0.total}</td>
                <td className="py-2.5 text-right text-[#CFE1F2]">{b1.total}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="p-4 border-t border-[#D4AF6A]/25 flex flex-wrap gap-2 justify-center bg-[#0D141E]">
          <button
            onClick={() =>
              startNewGame({
                ...game.settings,
                seed: Date.now() & 0xfffffff,
              })
            }
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF6A] to-[#B68D44] text-[#0B1017] font-bold text-sm cursor-pointer hover:brightness-110"
          >
            Реванш (нові кубики)
          </button>
          <button
            onClick={returnToLobby}
            className="px-5 py-2.5 rounded-xl border border-[#D4AF6A]/45 text-[#ECD29B] text-sm font-medium cursor-pointer hover:bg-white/5"
          >
            У меню / Змінити карти
          </button>
        </div>
      </div>
    </div>
  );
};
