import test from 'node:test';
import assert from 'node:assert/strict';
import { STORY_ROOMS, WORLDS, isWorldUnlocked, isRoomUnlocked } from './worlds';
import { validatePuzzleSpec } from './validator';
import {
  generateDailyPuzzle,
  generateEndlessPuzzle,
  generateCipherPuzzle,
  generatePatternMatrix,
} from './generators';
import {
  calculatePuzzleScore,
  calculateXpAward,
  getLevelInfo,
  calibrateAdaptiveOffset,
  computeStreakUpdate,
  checkPuzzleAnswer,
} from './scoring';

test('all 10 worlds and 54 story+secret rooms pass strict puzzle validation', () => {
  assert.equal(WORLDS.length, 10);
  const regularRooms = STORY_ROOMS.filter((r) => !r.isSecret);
  const secretRooms = STORY_ROOMS.filter((r) => r.isSecret);
  assert.equal(regularRooms.length, 50);
  assert.ok(secretRooms.length >= 4);

  for (const room of STORY_ROOMS) {
    const res = validatePuzzleSpec(room);
    assert.equal(
      res.valid,
      true,
      `Room ${room.id} (${room.title}) failed validation: ${res.errors.join('; ')}`,
    );
  }
});

test('procedural endless and daily generators always produce valid solvable puzzles', () => {
  for (let i = 0; i < 18; i++) {
    const p = generateEndlessPuzzle(i, i % 2 === 0 ? 'medium' : 'hard');
    const res = validatePuzzleSpec(p);
    assert.equal(res.valid, true, `Endless puzzle ${i} invalid: ${res.errors.join('; ')}`);
  }

  const days = [
    '2026-11-16',
    '2026-11-17',
    '2026-11-18',
    '2026-11-19',
    '2026-11-20',
    '2026-11-21',
    '2026-11-22',
  ];
  for (const day of days) {
    const dp = generateDailyPuzzle(day);
    const res = validatePuzzleSpec(dp);
    assert.equal(res.valid, true, `Daily puzzle ${day} invalid: ${res.errors.join('; ')}`);
  }

  const cipher = generateCipherPuzzle('test-seed', 'medium');
  assert.ok(cipher.payload.ciphertext && cipher.solution);
  const matrix = generatePatternMatrix('mat-seed', 'hard');
  assert.equal(matrix.payload.matrixCells?.length, 9);
});

test('scoring, XP level thresholds, adaptive difficulty, and streak math work accurately', () => {
  const perfectEasy = calculatePuzzleScore({
    difficulty: 'easy',
    timeSeconds: 18,
    targetTimeSeconds: 30,
    hintsUsed: 0,
    wrongAttempts: 0,
  });
  assert.equal(perfectEasy.total, 160); // 100 + 20 + 15 + 25 = 160 * 1.0

  const penalized = calculatePuzzleScore({
    difficulty: 'hard',
    timeSeconds: 90,
    targetTimeSeconds: 50,
    hintsUsed: 2,
    wrongAttempts: 2,
  });
  // (100 - 20 - 10) * 1.75 = 70 * 1.75 = 122.5 -> 123
  assert.equal(penalized.total, 123);

  assert.equal(getLevelInfo(0).title, 'Observer');
  assert.equal(getLevelInfo(3000).title, 'Maze Master');
  assert.ok(calculateXpAward({ difficulty: 'master', streakDays: 5, isBoss: true }) >= 200);

  const up = calibrateAdaptiveOffset(0, {
    solved: true,
    hintsUsed: 0,
    wrongAttempts: 0,
    fastSolve: true,
  });
  assert.equal(up.nextOffset, 1);
  assert.equal(up.calibrated, true);

  const streak1 = computeStreakUpdate(
    { currentStreak: 2, longestStreak: 2, lastActiveDate: '2026-11-20', streakDates: ['2026-11-19', '2026-11-20'] },
    '2026-11-21',
  );
  assert.equal(streak1.currentStreak, 3);
  assert.equal(streak1.longestStreak, 3);
});

test('world and room progression unlocks sequentially', () => {
  assert.equal(isWorldUnlocked(1, []), true);
  assert.equal(isWorldUnlocked(2, []), false);
  assert.equal(isWorldUnlocked(2, ['r1', 'r2', 'r3', 'r4']), true);
  assert.equal(isRoomUnlocked(STORY_ROOMS[0], []), true);
  assert.equal(isRoomUnlocked(STORY_ROOMS[1], []), false);
  assert.equal(isRoomUnlocked(STORY_ROOMS[1], ['r1']), true);
  assert.equal(checkPuzzleAnswer('  open ', 'OPEN'), true);
});
