import {
  Difficulty,
  SavedGameState,
  ScoreBreakdown,
  SkillCategory,
  SkillRatings,
} from './types';

export const DIFFICULTY_MULTIPLIER: Record<Difficulty, number> = {
  easy: 1.0,
  medium: 1.35,
  hard: 1.75,
  master: 2.25,
};

export const DIFFICULTY_XP: Record<Difficulty, number> = {
  easy: 20,
  medium: 40,
  hard: 75,
  master: 150,
};

export interface LevelThreshold {
  level: number;
  title: string;
  minXp: number;
  unlockDescription: string;
}

export const LEVEL_THRESHOLDS: LevelThreshold[] = [
  { level: 1, title: 'Observer', minXp: 0, unlockDescription: 'Entrance Chambers' },
  { level: 2, title: 'Thinker', minXp: 120, unlockDescription: 'Obsidian Frame Trim' },
  { level: 3, title: 'Solver', minXp: 300, unlockDescription: 'Pattern Vault Resonance' },
  { level: 4, title: 'Strategist', minXp: 580, unlockDescription: 'Indigo Astral Sigil' },
  { level: 5, title: 'Analyst', minXp: 950, unlockDescription: 'Cipher Matrix Accent' },
  { level: 6, title: 'Cipherbreaker', minXp: 1450, unlockDescription: 'Brass Astrolabe Crest' },
  { level: 7, title: 'Architect', minXp: 2100, unlockDescription: 'Architect Resonance Aura' },
  { level: 8, title: 'Maze Master', minXp: 3000, unlockDescription: 'Core Crown Emblem' },
];

export function calculatePuzzleScore(params: {
  difficulty: Difficulty;
  timeSeconds: number;
  targetTimeSeconds: number;
  hintsUsed: number;
  wrongAttempts: number;
}): ScoreBreakdown {
  const base = 100;
  const fastBonus = params.timeSeconds <= params.targetTimeSeconds ? 20 : 0;
  const noHintBonus = params.hintsUsed === 0 ? 15 : 0;
  const perfectBonus = params.hintsUsed === 0 && params.wrongAttempts === 0 ? 25 : 0;
  const hintPenalty = params.hintsUsed * 10;
  const attemptPenalty = params.wrongAttempts * 5;
  const multiplier = DIFFICULTY_MULTIPLIER[params.difficulty];

  const raw = Math.max(
    25,
    base + fastBonus + noHintBonus + perfectBonus - hintPenalty - attemptPenalty,
  );
  const total = Math.round(raw * multiplier);

  return {
    base,
    fastBonus,
    noHintBonus,
    perfectBonus,
    hintPenalty,
    attemptPenalty,
    multiplier,
    total,
  };
}

export function calculateXpAward(params: {
  difficulty: Difficulty;
  streakDays: number;
  isDaily?: boolean;
  isBoss?: boolean;
  noHints?: boolean;
}): number {
  const base = DIFFICULTY_XP[params.difficulty];
  const streakBonus = Math.min(30, params.streakDays * 3);
  const dailyBonus = params.isDaily ? 25 : 0;
  const bossBonus = params.isBoss ? 50 : 0;
  const cleanBonus = params.noHints ? 10 : 0;
  return base + streakBonus + dailyBonus + bossBonus + cleanBonus;
}

export function getLevelInfo(xp: number): {
  level: number;
  title: string;
  currentMinXp: number;
  nextMinXp: number | null;
  progressPercent: number;
  unlockDescription: string;
} {
  let current = LEVEL_THRESHOLDS[0];
  let next: LevelThreshold | null = LEVEL_THRESHOLDS[1];

  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (xp >= LEVEL_THRESHOLDS[i].minXp) {
      current = LEVEL_THRESHOLDS[i];
      next = LEVEL_THRESHOLDS[i + 1] ?? null;
    }
  }

  if (!next) {
    return {
      level: current.level,
      title: current.title,
      currentMinXp: current.minXp,
      nextMinXp: null,
      progressPercent: 100,
      unlockDescription: current.unlockDescription,
    };
  }

  const span = next.minXp - current.minXp;
  const earned = xp - current.minXp;
  const progressPercent = Math.max(0, Math.min(100, Math.round((earned / span) * 100)));

  return {
    level: current.level,
    title: current.title,
    currentMinXp: current.minXp,
    nextMinXp: next.minXp,
    progressPercent,
    unlockDescription: current.unlockDescription,
  };
}

export function updateSkillRatings(
  current: SkillRatings,
  category: SkillCategory,
  params: {
    solved: boolean;
    hintsUsed: number;
    wrongAttempts: number;
    fastSolve: boolean;
  },
): SkillRatings {
  const prev = current[category];
  let delta = 0;
  if (params.solved) {
    delta += 4;
    if (params.fastSolve) delta += 2;
    if (params.hintsUsed === 0) delta += 2;
    delta -= Math.min(3, params.wrongAttempts);
    delta -= Math.min(2, params.hintsUsed);
  } else {
    delta -= 2;
  }

  const updated = Math.max(30, Math.min(99, Math.round(prev + delta)));
  return {
    ...current,
    [category]: updated,
  };
}

export function calibrateAdaptiveOffset(
  currentOffset: number,
  params: {
    solved: boolean;
    hintsUsed: number;
    wrongAttempts: number;
    fastSolve: boolean;
  },
): { nextOffset: number; calibrated: boolean; direction: 'up' | 'down' | 'steady' } {
  let next = currentOffset;
  let direction: 'up' | 'down' | 'steady' = 'steady';

  if (params.solved && params.fastSolve && params.hintsUsed === 0 && params.wrongAttempts === 0) {
    next = Math.min(2, currentOffset + 1);
    direction = next > currentOffset ? 'up' : 'steady';
  } else if (!params.solved || params.wrongAttempts >= 3 || params.hintsUsed >= 3) {
    next = Math.max(-1, currentOffset - 1);
    direction = next < currentOffset ? 'down' : 'steady';
  }

  return {
    nextOffset: next,
    calibrated: next !== currentOffset,
    direction,
  };
}

export function resolveDifficultyWithOffset(
  base: Difficulty,
  offset: number,
): Difficulty {
  const order: Difficulty[] = ['easy', 'medium', 'hard', 'master'];
  const idx = order.indexOf(base);
  const clamped = Math.max(0, Math.min(order.length - 1, idx + offset));
  return order[clamped];
}

export function computeStreakUpdate(
  state: Pick<SavedGameState, 'currentStreak' | 'longestStreak' | 'lastActiveDate' | 'streakDates'>,
  todayDateStr: string,
): {
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string;
  streakDates: string[];
} {
  if (state.lastActiveDate === todayDateStr) {
    return {
      currentStreak: Math.max(1, state.currentStreak),
      longestStreak: Math.max(1, state.longestStreak),
      lastActiveDate: todayDateStr,
      streakDates: state.streakDates.includes(todayDateStr)
        ? state.streakDates
        : [...state.streakDates, todayDateStr],
    };
  }

  let nextStreak = 1;
  if (state.lastActiveDate) {
    const prev = new Date(`${state.lastActiveDate}T00:00:00Z`);
    const curr = new Date(`${todayDateStr}T00:00:00Z`);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      nextStreak = state.currentStreak + 1;
    }
  }

  const nextDates = state.streakDates.includes(todayDateStr)
    ? state.streakDates
    : [...state.streakDates.slice(-29), todayDateStr];

  return {
    currentStreak: nextStreak,
    longestStreak: Math.max(state.longestStreak, nextStreak),
    lastActiveDate: todayDateStr,
    streakDates: nextDates,
  };
}

export function normalizeAnswer(input: string): string {
  return input
    .trim()
    .toUpperCase()
    .replace(/\s+/g, ' ');
}

export function checkPuzzleAnswer(
  userInput: string,
  canonicalSolution: string,
  acceptableAnswers?: string[],
): boolean {
  const norm = normalizeAnswer(userInput);
  if (!norm) return false;
  if (norm === normalizeAnswer(canonicalSolution)) return true;
  if (acceptableAnswers) {
    return acceptableAnswers.some((ans) => normalizeAnswer(ans) === norm);
  }
  return false;
}
