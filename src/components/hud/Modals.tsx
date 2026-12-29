import React from 'react';
import { Award, Coins, Sparkles, Trophy, X } from 'lucide-react';
import { describeTile, KNOWLEDGE_DEFS, PHASE_GOAL_DEFS, ZONES } from '../../engine/catalog';
import { getMapById } from '../../engine/maps';
import type { GameState, ScoreBreakdown } from '../../engine/types';
import { useGameStore } from '../../store/useGameStore';
import { HexTileButton, LunaCatSVG, MoonCoinSVG, StarDustSVG } from '../art/ArtIcons';

export const TileInspectorModal: React.FC = () => {
  const { inspectedTile, inspectTile } = useGameStore();
  if (!inspectedTile) return null;

  const info = describeTile(inspectedTile);
  const zm = ZONES[inspectedTile.zone];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={() => inspectTile(null)}
    >
      <div
        className="plaque-panel rounded-2xl max-w-sm w-full p-5 space-y-3"
        style={{ borderColor: zm.border }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <HexTileButton tile={inspectedTile} size="lg" />
            <div>
              <h3 className="font-serif-deco font-bold text-2xl text-[#F5EDDF] leading-tight">
                {info.title}
              </h3>
              <div className="text-xs text-[#A4AEB9]">{info.subtitle}</div>
            </div>
          </div>
          <button
            onClick={() => inspectTile(null)}
            className="obsidian-button p-1.5 rounded-lg text-[#9FA8B3] cursor-pointer"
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
        {inspectedTile.zone === 'knowledge' && inspectedTile.knowledgeId && (
          <div className="text-[11px] text-[#A4AEB9] pt-1 border-t border-[#D4AF6A]/18">
            Позначка на полі: <strong className="text-[#F7E3A8]">{KNOWLEDGE_DEFS[inspectedTile.knowledgeId]?.microBadge}</strong>
          </div>
        )}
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
      const die =
        player.dice.find((d) => d.id === (a.dieId || selectedDieId)) ??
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
        className="plaque-panel art-gold-frame rounded-2xl max-w-md w-full p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <h3 className="font-serif-deco font-bold text-2xl text-[#F7E3A8]">
            Резерв заповнено (3/3)
          </h3>
          <p className="text-xs text-[#A4AEB9]">
            Оберіть слот, плитку з якого замінити новою:
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {player.reserve.map((t, idx) => {
            if (!t) return null;
            return (
              <div key={idx} className="recessed-well rounded-xl p-2 flex flex-col items-center gap-1.5">
                <HexTileButton tile={t} size="md" highlighted onClick={() => handlePickSlot(idx)} />
                <button
                  onClick={() => handlePickSlot(idx)}
                  className="text-[10.5px] font-semibold text-[#F7E3A8] cursor-pointer hover:underline"
                >
                  Замінити
                </button>
              </div>
            );
          })}
        </div>
        <button
          onClick={closeReplacePrompt}
          className="obsidian-button w-full py-2 rounded-lg text-xs text-[#CBD3DD] cursor-pointer"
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
        className="plaque-panel rounded-2xl max-w-lg w-full max-h-[75vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#D4AF6A]/25">
          <h3 className="font-serif-deco font-bold text-2xl text-[#F7E3A8]">Хроніка партії</h3>
          <button
            onClick={() => toggleLogModal(false)}
            className="obsidian-button p-1.5 rounded-lg text-[#9FA8B3] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {[...game.historyLog].reverse().map((e) => (
            <div
              key={e.id}
              className="recessed-well flex items-start justify-between gap-2 text-xs px-2.5 py-1.5 rounded-lg"
            >
              <div>
                <span className="text-[10px] text-[#8C98A7] mr-1.5">
                  Ф{e.phase}·Р{e.round}
                </span>
                {e.playerId !== null && (
                  <span
                    className={`font-semibold mr-1 ${
                      e.playerId === 0 ? 'text-[#F4DCA1]' : 'text-[#CFE1F2]'
                    }`}
                  >
                    {e.playerId === 0 ? '☾' : '◉'} {game.players[e.playerId].name}:
                  </span>
                )}
                <span className="text-[#DCE2EA]">{e.text}</span>
              </div>
              {e.deltaVp !== undefined && e.deltaVp > 0 && (
                <span className="font-bold text-[#59C9A2] shrink-0">+{e.deltaVp}</span>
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
    <div className="fixed inset-x-0 top-20 z-40 flex justify-center px-4 pointer-events-none">
      <div
        onClick={dismissPassBanner}
        className="pointer-events-auto cursor-pointer plaque-panel art-gold-frame flex items-center gap-3 px-4 py-2 rounded-full"
      >
        <LunaCatSVG className="w-8 h-7" glow={false} />
        <span className="text-xs sm:text-sm text-[#F5EDDF]">
          Передайте планшет: <strong className="text-[#F7E3A8]">{passBannerPlayer}</strong>
        </span>
      </div>
    </div>
  );
};

/** Celebratory floating score/event toast */
export const RewardToast: React.FC = () => {
  const { rewardToast, dismissRewardToast } = useGameStore();
  if (!rewardToast) return null;

  return (
    <div className="fixed inset-x-0 top-24 z-50 flex justify-center px-4 pointer-events-none">
      <div
        onClick={dismissRewardToast}
        className="pointer-events-auto flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-[#3D2E10] via-[#261E0D] to-[#3D2E10] border border-[#F7E3A8] shadow-[0_8px_30px_rgba(0,0,0,0.75)] animate-gold-pulse"
      >
        <Sparkles className="w-4 h-4 text-[#F7E3A8]" />
        <span className="font-serif-deco font-bold text-base text-[#FFF4CC]">
          {rewardToast.text}
        </span>
      </div>
    </div>
  );
};

/** Phase Transition Summary Modal so players understand every inter-phase reward */
export const PhaseSummaryModal: React.FC<{ game: GameState }> = () => {
  const { phaseSummary, dismissPhaseSummary } = useGameStore();
  if (!phaseSummary) return null;

  const roman = ['I', 'II', 'III', 'IV', 'V'];
  const goalDef = PHASE_GOAL_DEFS.find((g) => g.id === phaseSummary.goalId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 backdrop-blur-sm p-4"
      onClick={dismissPhaseSummary}
    >
      <div
        className="plaque-panel art-gold-frame rounded-2xl max-w-md w-full p-5 space-y-4 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <LunaCatSVG className="w-16 h-14 mx-auto" glow />
        <div>
          <div className="text-[11px] uppercase tracking-[0.25em] text-[#D4AF6A]">
            Підсумок фази {roman[phaseSummary.finishedPhase - 1]}
          </div>
          <h3 className="font-serif-deco font-bold text-2xl text-[#FFF3C4] mt-0.5">
            Початок фази {roman[phaseSummary.nextPhase - 1]}
          </h3>
        </div>

        <div className="space-y-2 text-left text-xs">
          {goalDef && (
            <div className="recessed-well rounded-xl p-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#F7E3A8] shrink-0" />
                <div>
                  <div className="font-semibold text-[#F7E3A8]">{goalDef.name}</div>
                  <div className="text-[10.5px] text-[#A4AEB9]">{phaseSummary.goalText}</div>
                </div>
              </div>
              <span className="font-serif-deco font-bold text-sm text-[#59C9A2]">
                +{phaseSummary.goalReward}
              </span>
            </div>
          )}

          <div className="recessed-well rounded-xl p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Coins className="w-4 h-4 text-[#F7E3A8] shrink-0" />
              <div>
                <div className="font-semibold text-[#F5EDDF]">Дохід Майстерень</div>
                <div className="text-[10.5px] text-[#A4AEB9]">{phaseSummary.workshopText}</div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <MoonCoinSVG size={16} />
              <StarDustSVG size={14} />
            </div>
          </div>

          <div className="recessed-well rounded-xl p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#F7E3A8] shrink-0" />
              <div>
                <div className="font-semibold text-[#F5EDDF]">Золотий Міст Луни</div>
                <div className="text-[10.5px] text-[#A4AEB9]">{phaseSummary.lunaText}</div>
              </div>
            </div>
          </div>
        </div>

        <button
          onClick={dismissPhaseSummary}
          className="brass-button w-full py-2.5 rounded-xl font-bold text-sm cursor-pointer"
        >
          Почати фазу {roman[phaseSummary.nextPhase - 1]}
        </button>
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-sm p-3">
      <div className="plaque-panel art-gold-frame rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="p-5 text-center border-b border-[#D4AF6A]/28 bg-gradient-to-b from-[#1D2838] to-[#0C121B]">
          <LunaCatSVG className="w-20 h-16 mx-auto mb-1" />
          <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-[#F7E3A8]">
            <Award className="w-4 h-4" />
            Партію завершено
          </div>
          <h2 className="font-serif-deco font-bold text-3xl text-[#FFF4CC] mt-1">{winnerText}</h2>
          <div className="text-xs text-[#A4AEB9] mt-1">
            {getMapById(game.players[0].mapId).name} vs {getMapById(game.players[1].mapId).name}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <table className="w-full text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#D4AF6A]/28 text-[#9FA8B3]">
                <th className="text-left py-2">Категорія</th>
                <th className="text-right py-2 text-[#F4DCA1]">☾ {game.players[0].name}</th>
                <th className="text-right py-2 text-[#CFE1F2]">◉ {game.players[1].name}</th>
              </tr>
            </thead>
            <tbody>
              {SCORE_ROWS.map((row) => (
                <tr key={row.key} className="border-b border-white/5">
                  <td className="py-1.5 text-[#CBD3DD]">{row.label}</td>
                  <td className="py-1.5 text-right font-medium text-[#F5EDDF]">{b0[row.key]}</td>
                  <td className="py-1.5 text-right font-medium text-[#F5EDDF]">{b1[row.key]}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-[#D4AF6A]/55 font-serif-deco font-bold text-xl">
                <td className="py-2.5 text-[#F7E3A8]">Разом</td>
                <td className="py-2.5 text-right text-[#F7E3A8]">{b0.total}</td>
                <td className="py-2.5 text-right text-[#CFE1F2]">{b1.total}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="p-4 border-t border-[#D4AF6A]/28 flex flex-wrap gap-2.5 justify-center bg-[#090E16]">
          <button
            onClick={() =>
              startNewGame({
                ...game.settings,
                seed: Date.now() & 0xfffffff,
              })
            }
            className="brass-button px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer"
          >
            Реванш (нові кубики)
          </button>
          <button
            onClick={returnToLobby}
            className="obsidian-button px-5 py-2.5 rounded-xl text-[#ECD29B] text-sm font-medium cursor-pointer"
          >
            У меню / Змінити карти
          </button>
        </div>
      </div>
    </div>
  );
};
