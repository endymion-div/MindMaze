import { LeaderboardEntry, SavedGameState } from '../game/types';
import { DEMO_LEADERBOARD_CONTENDERS } from '../game/achievements';
import { getSupabaseClient } from './supabaseClient';

const STORAGE_KEY = 'mindmaze_save_v1';

export function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createInitialGameState(): SavedGameState {
  return {
    profile: {
      name: 'Traveler',
      username: 'Observer_01',
      avatarId: 'observer',
      createdAt: new Date().toISOString(),
    },
    xp: 0,
    bestScore: 0,
    totalScore: 0,
    currentStreak: 0,
    longestStreak: 0,
    lastActiveDate: null,
    streakDates: [],
    solvedRoomIds: [],
    discoveredSecretIds: [],
    unlockedAchievements: [],
    skills: {
      logic: 50,
      pattern: 50,
      memory: 50,
      observation: 50,
      spatial: 50,
      math: 50,
      lateral: 50,
      crypto: 50,
    },
    adaptiveOffset: {
      logic: 0,
      pattern: 0,
      memory: 0,
      observation: 0,
      spatial: 0,
      math: 0,
      lateral: 0,
      crypto: 0,
    },
    history: [],
    dailyCompletedDates: {},
    endlessBestStreak: 0,
    totalHintsUsed: 0,
    totalAttempts: 0,
    settings: {
      soundEnabled: true,
      ambienceEnabled: false,
      reducedMotion: false,
      highContrast: false,
    },
  };
}

export function loadGameState(): SavedGameState {
  if (typeof window === 'undefined') return createInitialGameState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialGameState();
    const parsed = JSON.parse(raw) as Partial<SavedGameState>;
    const base = createInitialGameState();
    return {
      ...base,
      ...parsed,
      profile: { ...base.profile, ...(parsed.profile ?? {}) },
      skills: { ...base.skills, ...(parsed.skills ?? {}) },
      adaptiveOffset: { ...base.adaptiveOffset, ...(parsed.adaptiveOffset ?? {}) },
      settings: { ...base.settings, ...(parsed.settings ?? {}) },
      solvedRoomIds: Array.isArray(parsed.solvedRoomIds) ? parsed.solvedRoomIds : [],
      discoveredSecretIds: Array.isArray(parsed.discoveredSecretIds) ? parsed.discoveredSecretIds : [],
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? parsed.unlockedAchievements : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
      streakDates: Array.isArray(parsed.streakDates) ? parsed.streakDates : [],
      dailyCompletedDates: parsed.dailyCompletedDates ?? {},
    };
  } catch {
    return createInitialGameState();
  }
}

export function saveGameState(state: SavedGameState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }

  // Optional async Supabase sync if configured
  const sb = getSupabaseClient();
  if (sb) {
    sb.from('mindmaze_leaderboard')
      .upsert(
        {
          username: state.profile.username,
          avatar_id: state.profile.avatarId,
          xp: state.xp,
          best_score: state.bestScore,
          puzzles_solved: state.history.filter((h) => h.solved).length,
          daily_score: state.dailyCompletedDates[getTodayDateStr()] ?? 0,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'username' },
      )
      .then(() => {});
  }
}

export function resetGameState(): SavedGameState {
  const fresh = createInitialGameState();
  saveGameState(fresh);
  return fresh;
}

export async function fetchLeaderboard(
  playerState: SavedGameState,
  scope: 'global' | 'weekly' | 'daily',
): Promise<LeaderboardEntry[]> {
  const today = getTodayDateStr();
  const playerEntry: LeaderboardEntry = {
    username: playerState.profile.username || 'Observer_01',
    avatarId: playerState.profile.avatarId,
    xp: playerState.xp,
    bestScore: playerState.bestScore,
    puzzlesSolved: playerState.history.filter((h) => h.solved).length,
    dailyScore: playerState.dailyCompletedDates[today] ?? 0,
    weeklyXp: playerState.xp,
    isPlayer: true,
  };

  let entries: LeaderboardEntry[] = [...DEMO_LEADERBOARD_CONTENDERS];

  const sb = getSupabaseClient();
  if (sb) {
    try {
      const { data } = await sb
        .from('mindmaze_leaderboard')
        .select('username, avatar_id, xp, best_score, puzzles_solved, daily_score')
        .order('xp', { ascending: false })
        .limit(20);
      if (data && data.length > 0) {
        const remote = data.map((row) => ({
          username: String(row.username),
          avatarId: String(row.avatar_id || 'observer'),
          xp: Number(row.xp || 0),
          bestScore: Number(row.best_score || 0),
          puzzlesSolved: Number(row.puzzles_solved || 0),
          dailyScore: Number(row.daily_score || 0),
          weeklyXp: Number(row.xp || 0),
          isPlayer: row.username === playerEntry.username,
        }));
        entries = remote;
      }
    } catch {
      // fall back to local contenders
    }
  }

  const withoutDupPlayer = entries.filter(
    (e) => e.username.toLowerCase() !== playerEntry.username.toLowerCase(),
  );
  const merged = [...withoutDupPlayer, playerEntry];

  merged.sort((a, b) => {
    if (scope === 'daily') return (b.dailyScore ?? 0) - (a.dailyScore ?? 0);
    if (scope === 'weekly') return (b.weeklyXp ?? b.xp) - (a.weeklyXp ?? a.xp);
    return b.xp - a.xp;
  });

  return merged.map((e, idx) => ({ ...e, rank: idx + 1 }));
}
