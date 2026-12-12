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

test('all story Caesar ciphers have consistent shift and logic doors are uniquely solvable', () => {
  const allPuzzles = [
    ...STORY_ROOMS,
    ...STORY_ROOMS.flatMap((r) => (r.bossStages ?? []).map((st) => ({ ...st.subPuzzle, id: `${r.id}_s${st.stageNumber}` }))),
  ];

  // Verify every Caesar cipher decodes with a single uniform shift to solution
  for (const p of allPuzzles) {
    if (p.mechanic === 'cipher_wheel' && p.payload.cipherMode === 'caesar' && p.payload.ciphertext) {
      const cText = p.payload.ciphertext.replace(/[^A-Z]/g, '');
      const pText = p.solution.replace(/[^A-Z]/g, '');
      assert.equal(cText.length, pText.length, `Cipher length mismatch in ${p.id}`);
      const shifts = new Set(
        cText.split('').map((ch, idx) => (ch.charCodeAt(0) - pText.charCodeAt(idx) + 26) % 26),
      );
      assert.equal(shifts.size, 1, `Inconsistent Caesar shift in ${p.id}: ${cText} -> ${pText}`);
    }
  }

  // Verify r2 truth table: A("behind B"), B("NOT behind me"), C("NOT behind me") -> exactly 1 true uniquely at C
  const r2 = STORY_ROOMS.find((r) => r.id === 'r2')!;
  const r2Cases = ['A', 'B', 'C'].filter((loc) => {
    const trues = [loc === 'B', loc !== 'B', loc !== 'C'].filter(Boolean).length;
    return trues === 1;
  });
  assert.deepEqual(r2Cases, [r2.solution]);

  // Verify r19 truth table: A("B or C"), B("behind D"), C("A is true"), D("A or B") -> exactly 2 true uniquely at C
  const r19 = STORY_ROOMS.find((r) => r.id === 'r19')!;
  const r19Cases = ['A', 'B', 'C', 'D'].filter((loc) => {
    const aTrue = loc === 'B' || loc === 'C';
    const bTrue = loc === 'D';
    const cTrue = aTrue;
    const dTrue = loc === 'A' || loc === 'B';
    return [aTrue, bTrue, cTrue, dTrue].filter(Boolean).length === 2;
  });
  assert.deepEqual(r19Cases, [r19.solution]);

  // Verify r20 Stage 1 truth table: A("behind me"), B("NOT behind A"), C("NOT behind me") -> exactly 1 true uniquely at C
  const r20s1 = STORY_ROOMS.find((r) => r.id === 'r20')!.bossStages![0].subPuzzle;
  const r20Cases = ['A', 'B', 'C'].filter((loc) => {
    const trues = [loc === 'A', loc !== 'A', loc !== 'C'].filter(Boolean).length;
    return trues === 1;
  });
  assert.deepEqual(r20Cases, [r20s1.solution]);
});

