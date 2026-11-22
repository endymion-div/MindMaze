import { AchievementDef, LeaderboardEntry, SavedGameState } from './types';
import { WORLDS } from './worlds';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_step',
    title: 'First Step',
    description: 'Unlock your very first door inside the MindMaze.',
    category: 'progression',
    xpReward: 25,
  },
  {
    id: 'perfect_mind',
    title: 'Perfect Mind',
    description: 'Solve 10 puzzles without using a single hint.',
    category: 'mastery',
    xpReward: 100,
  },
  {
    id: 'observant',
    title: 'Observant',
    description: 'Complete 5 Observation chambers with precision.',
    category: 'mastery',
    xpReward: 75,
  },
  {
    id: 'cipherbreaker',
    title: 'Cipherbreaker',
    description: 'Decode 5 Cryptography puzzles inside the maze.',
    category: 'mastery',
    xpReward: 75,
  },
  {
    id: 'no_escape',
    title: 'No Hints Needed',
    description: 'Complete an entire World (all 5 rooms) without using any hints.',
    category: 'mastery',
    xpReward: 150,
  },
  {
    id: 'speed_thinker',
    title: 'Speed Thinker',
    description: 'Solve a Hard or Master puzzle under its target time.',
    category: 'speed',
    xpReward: 80,
  },
  {
    id: 'secret_seeker',
    title: 'Secret Seeker',
    description: 'Uncover a hidden chamber concealed off the main maze path.',
    category: 'secret',
    xpReward: 120,
  },
  {
    id: 'boss_slayer',
    title: 'Gatebreaker',
    description: 'Defeat your first multi-stage Boss Chamber.',
    category: 'progression',
    xpReward: 100,
  },
  {
    id: 'streak_3',
    title: 'Steady Resonance',
    description: 'Maintain a 3-day thinking streak.',
    category: 'progression',
    xpReward: 60,
  },
  {
    id: 'maze_master',
    title: 'Maze Master',
    description: 'Conquer The Core and escape the MindMaze.',
    category: 'progression',
    xpReward: 300,
  },
];

export function evaluateNewAchievements(state: SavedGameState): AchievementDef[] {
  const unlocked = new Set(state.unlockedAchievements);
  const newlyUnlocked: AchievementDef[] = [];

  const solvedCount = state.history.filter((h) => h.solved).length;
  const noHintSolves = state.history.filter((h) => h.solved && h.hintsUsed === 0).length;
  const obsSolves = state.history.filter((h) => h.solved && h.category === 'observation').length;
  const cryptoSolves = state.history.filter((h) => h.solved && h.category === 'crypto').length;
  const fastHardSolve = state.history.some(
    (h) => h.solved && (h.difficulty === 'hard' || h.difficulty === 'master') && h.timeSeconds <= 45,
  );
  const bossSolves = state.solvedRoomIds.some((id) =>
    ['r10', 'r20', 'r30', 'r40', 'r45', 'r50'].includes(id),
  );

  // Check if any world (1..10) has all 5 rooms solved with zero hints in history
  const noHintWorld = WORLDS.some((world) => {
    const startRoom = (world.id - 1) * 5 + 1;
    const roomIds = Array.from({ length: 5 }, (_, i) => `r${startRoom + i}`);
    const allSolved = roomIds.every((id) => state.solvedRoomIds.includes(id));
    if (!allSolved) return false;
    return roomIds.every((id) =>
      state.history.some((h) => h.puzzleId === id && h.solved && h.hintsUsed === 0),
    );
  });

  const checks: Array<[string, boolean]> = [
    ['first_step', solvedCount >= 1 || state.solvedRoomIds.length >= 1],
    ['perfect_mind', noHintSolves >= 10],
    ['observant', obsSolves >= 5],
    ['cipherbreaker', cryptoSolves >= 5],
    ['no_escape', noHintWorld],
    ['speed_thinker', fastHardSolve],
    ['secret_seeker', state.discoveredSecretIds.length >= 1],
    ['boss_slayer', bossSolves],
    ['streak_3', state.currentStreak >= 3],
    ['maze_master', state.solvedRoomIds.includes('r50')],
  ];

  for (const [id, condition] of checks) {
    if (condition && !unlocked.has(id)) {
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (def) newlyUnlocked.push(def);
    }
  }

  return newlyUnlocked;
}

export const DEMO_LEADERBOARD_CONTENDERS: LeaderboardEntry[] = [
  {
    username: 'KaelenVex',
    avatarId: 'cipher',
    xp: 3420,
    bestScore: 348,
    puzzlesSolved: 54,
    dailyScore: 245,
    weeklyXp: 890,
  },
  {
    username: 'Nyx_Theorem',
    avatarId: 'observer',
    xp: 2810,
    bestScore: 325,
    puzzlesSolved: 46,
    dailyScore: 220,
    weeklyXp: 760,
  },
  {
    username: 'SorenDial',
    avatarId: 'prism',
    xp: 2150,
    bestScore: 295,
    puzzlesSolved: 38,
    dailyScore: 210,
    weeklyXp: 640,
  },
  {
    username: 'Astra_09',
    avatarId: 'astrolabe',
    xp: 1640,
    bestScore: 270,
    puzzlesSolved: 29,
    dailyScore: 195,
    weeklyXp: 510,
  },
  {
    username: 'EchoMancer',
    avatarId: 'observer',
    xp: 980,
    bestScore: 235,
    puzzlesSolved: 19,
    dailyScore: 175,
    weeklyXp: 340,
  },
  {
    username: 'Vespera',
    avatarId: 'cipher',
    xp: 520,
    bestScore: 190,
    puzzlesSolved: 11,
    dailyScore: 150,
    weeklyXp: 210,
  },
];
