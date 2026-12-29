import { describe, expect, it } from 'vitest';
import { chooseNextAiAction } from '../ai';
import { applyAction, createNewGame } from '../rules';
import type { AiDifficulty } from '../types';

function runAiDuel(difficulty: Exclude<AiDifficulty, 'none'>, seed: number) {
  let state = createNewGame({
    phasesCount: 5,
    diceMode: 'classic',
    mapSelectionMode: 'random',
    playerNames: ['АІ-1', 'АІ-2'],
    selectedMapIds: ['orion', 'twin-moon'],
    seed,
    aiDifficulty: difficulty,
  });

  let usedAstrolabe = false;
  let guard = 0;
  while (state.status === 'playing' && guard < 1800) {
    guard++;
    const act = chooseNextAiAction(state, difficulty, usedAstrolabe);
    const next = applyAction(state, act);
    expect(next).not.toBe(state);
    if (act.type === 'END_TURN') usedAstrolabe = false;
    state = next;
  }
  return state;
}

describe('Solo AI opponent (Архіваріус Луни)', () => {
  for (const diff of ['apprentice', 'astronomer', 'grandmaster'] as const) {
    it(`completes full 5-phase match cleanly on "${diff}"`, () => {
      const end = runAiDuel(diff, 2026 + diff.length * 13);
      expect(end.status).toBe('finished');
      expect(end.scoreBreakdown).toBeDefined();
      expect(end.scoreBreakdown![0].total).toBeGreaterThan(10);
      expect(end.scoreBreakdown![1].total).toBeGreaterThan(10);
    });
  }
});
