import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Lock, RotateCcw, Shield, Sparkles, Trophy, Volume2, VolumeX } from 'lucide-react';
import { Difficulty, GameSettings, LeaderboardEntry, SavedGameState, SkillCategory } from '../game/types';
import { ACHIEVEMENTS } from '../game/achievements';
import { fetchLeaderboard } from '../services/persistence';
import { soundEngine } from '../audio/soundEngine';

export const AchievementsView: React.FC<{ unlockedIds: string[] }> = ({ unlockedIds }) => {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">Achievements</h2>
          <p className="mt-1 text-sm text-slate-400">
            Milestones earned across logic, speed, mastery, and hidden chambers.
          </p>
        </div>
        <div className="font-mono-num text-xs text-slate-300">
          Unlocked: <strong className="text-amber-300">{unlockedIds.length}</strong> / {ACHIEVEMENTS.length}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ACHIEVEMENTS.map((ach) => {
          const unlocked = unlockedIds.includes(ach.id);
          return (
            <div
              key={ach.id}
              className={`flex flex-col justify-between rounded-xl border p-5 transition-all ${
                unlocked
                  ? 'border-amber-400/45 bg-[#121625]'
                  : 'border-slate-800/80 bg-[#0B0F19] opacity-70'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium tracking-wider text-slate-400 uppercase">
                    {ach.category}
                  </span>
                  {unlocked ? (
                    <Award className="h-5 w-5 text-amber-300" />
                  ) : (
                    <Lock className="h-4 w-4 text-slate-600" />
                  )}
                </div>
                <h3 className="font-display mt-2 text-lg font-semibold text-white">{ach.title}</h3>
                <p className="mt-1 text-sm text-slate-400">{ach.description}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs">
                <span className="font-mono-num text-indigo-300">+{ach.xpReward} XP</span>
                <span className={unlocked ? 'text-emerald-300 font-semibold' : 'text-slate-500'}>
                  {unlocked ? 'Earned' : 'Locked'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const LeaderboardView: React.FC<{ state: SavedGameState }> = ({ state }) => {
  const [scope, setScope] = useState<'global' | 'weekly' | 'daily'>('global');
  const [rows, setRows] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    fetchLeaderboard(state, scope).then(setRows);
  }, [state, scope]);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">Leaderboard</h2>
          <p className="mt-1 text-sm text-slate-400">
            Rankings determined purely by puzzle mastery and solve precision.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0D121E] p-1">
          {(['global', 'weekly', 'daily'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setScope(tab);
              }}
              className={`min-h-[36px] rounded-md px-3.5 text-xs font-semibold capitalize transition-colors ${
                scope === tab ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-[#0D121E]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 text-xs text-slate-400 uppercase">
            <tr>
              <th className="px-4 py-3.5">Rank</th>
              <th className="px-4 py-3.5">Explorer</th>
              <th className="px-4 py-3.5">XP</th>
              <th className="px-4 py-3.5">Best Score</th>
              <th className="px-4 py-3.5">Solved</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {rows.map((row) => (
              <tr
                key={row.username}
                className={row.isPlayer ? 'bg-indigo-500/15 text-white' : 'text-slate-300'}
              >
                <td className="font-mono-num px-4 py-3.5 font-bold">
                  {row.rank === 1 ? (
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <Trophy className="h-4 w-4" /> #1
                    </span>
                  ) : (
                    `#${row.rank}`
                  )}
                </td>
                <td className="px-4 py-3.5 font-medium">
                  {row.username} {row.isPlayer && <span className="ml-1 text-xs text-indigo-300">(You)</span>}
                </td>
                <td className="font-mono-num px-4 py-3.5">
                  {scope === 'daily' ? `${row.dailyScore ?? 0} daily` : `${row.xp} XP`}
                </td>
                <td className="font-mono-num px-4 py-3.5">{row.bestScore}</td>
                <td className="font-mono-num px-4 py-3.5">{row.puzzlesSolved}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const PracticeLauncher: React.FC<{
  onLaunchPractice: (cat: SkillCategory, diff: Difficulty) => void;
  onLaunchChallenge: () => void;
}> = ({ onLaunchPractice, onLaunchChallenge }) => {
  const [category, setCategory] = useState<SkillCategory>('pattern');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      <div className="rounded-2xl border border-slate-800 bg-[#0D121E] p-6">
        <h2 className="font-display text-2xl font-bold text-white">Practice Mode</h2>
        <p className="mt-1 text-sm text-slate-400">
          Train any intelligence domain at your chosen complexity with unlimited deterministic chambers.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prac-cat" className="mb-1.5 block text-xs text-slate-400">
              Puzzle Category
            </label>
            <select
              id="prac-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as SkillCategory)}
              className="min-h-[46px] w-full rounded-lg border border-slate-700 bg-[#121829] px-3.5 text-sm text-white"
            >
              <option value="pattern">Pattern Recognition</option>
              <option value="logic">Logic & Relays</option>
              <option value="memory">Memory & Recall</option>
              <option value="observation">Observation</option>
              <option value="crypto">Cryptography</option>
              <option value="math">Mathematical Reasoning</option>
              <option value="spatial">Spatial Alignment</option>
            </select>
          </div>
          <div>
            <label htmlFor="prac-diff" className="mb-1.5 block text-xs text-slate-400">
              Difficulty Tier
            </label>
            <select
              id="prac-diff"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty)}
              className="min-h-[46px] w-full rounded-lg border border-slate-700 bg-[#121829] px-3.5 text-sm text-white"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
              <option value="master">Master</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onLaunchPractice(category, difficulty);
          }}
          className="mt-5 inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-indigo-500 px-6 text-sm font-semibold text-white hover:bg-indigo-400"
        >
          <Sparkles className="h-4 w-4" />
          <span>Enter Practice Chamber</span>
        </button>
      </div>

      <div className="rounded-2xl border border-rose-500/30 bg-[#130E18] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-rose-300 uppercase">
              <Shield className="h-4 w-4" />
              <span>High-Stakes Protocol</span>
            </div>
            <h3 className="font-display mt-1 text-xl font-bold text-white">Challenge Mode</h3>
            <p className="mt-1 text-sm text-slate-400">
              60-second countdown · Hard/Master complexity · Maximum 1 hint allowed.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onLaunchChallenge();
            }}
            className="min-h-[46px] rounded-lg border border-rose-400/60 bg-rose-500/20 px-5 text-sm font-semibold text-rose-100 hover:bg-rose-500/35"
          >
            Start 60s Challenge
          </button>
        </div>
      </div>
    </div>
  );
};

export const SettingsAndHelpView: React.FC<{
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onNewGame: () => void;
  onResetProgress: () => void;
}> = ({ settings, onUpdateSettings, onNewGame, onResetProgress }) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const toggle = (key: keyof GameSettings) => {
    soundEngine.playClick();
    onUpdateSettings({ ...settings, [key]: !settings[key] });
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      <div className="rounded-2xl border border-slate-800 bg-[#0D121E] p-6">
        <h2 className="font-display text-2xl font-bold text-white">How MindMaze Works</h2>
        <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-300">
          <p>
            You awaken inside ten escalating Worlds. Each chamber holds an interactive mechanism—symbol sequences,
            coupled relay breakers, cipher wheels, memory constellations, visual inspections, and multi-stage Boss locks.
          </p>
          <p>
            <strong className="text-white">Adaptive Difficulty:</strong> Solve swiftly without hints and the maze
            calibrates upward. Struggle repeatedly, and the Architect eases future chambers.
          </p>
          <p>
            <strong className="text-white">3-Tier Hints &amp; The Architect:</strong> Request up to three progressive
            nudges per room, or consult The Architect AI for Socratic reasoning without direct spoilers.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#0D121E] p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-white">Audio, Accessibility &amp; Save Data</h3>

        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => toggle('soundEnabled')}
            className="flex min-h-[52px] items-center justify-between rounded-xl border border-slate-800 bg-[#121829] px-4 text-sm text-slate-200 hover:border-slate-600"
          >
            <span className="flex items-center gap-2">
              {settings.soundEnabled ? <Volume2 className="h-4 w-4 text-indigo-300" /> : <VolumeX className="h-4 w-4 text-slate-500" />}
              Sound Effects
            </span>
            <span className="font-mono-num text-xs text-indigo-300">{settings.soundEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => toggle('ambienceEnabled')}
            className="flex min-h-[52px] items-center justify-between rounded-xl border border-slate-800 bg-[#121829] px-4 text-sm text-slate-200 hover:border-slate-600"
          >
            <span>Chamber Ambience Drone</span>
            <span className="font-mono-num text-xs text-indigo-300">{settings.ambienceEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => toggle('reducedMotion')}
            className="flex min-h-[52px] items-center justify-between rounded-xl border border-slate-800 bg-[#121829] px-4 text-sm text-slate-200 hover:border-slate-600"
          >
            <span>Reduced Motion</span>
            <span className="font-mono-num text-xs text-indigo-300">{settings.reducedMotion ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => toggle('highContrast')}
            className="flex min-h-[52px] items-center justify-between rounded-xl border border-slate-800 bg-[#121829] px-4 text-sm text-slate-200 hover:border-slate-600"
          >
            <span>High Contrast Borders</span>
            <span className="font-mono-num text-xs text-indigo-300">{settings.highContrast ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-slate-800 pt-4">
          <button
            type="button"
            onClick={onNewGame}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-4 text-xs font-semibold text-indigo-100 hover:bg-indigo-500/25"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Start New Story Run (Keep Profile)</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset All Progress</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onResetProgress();
                }}
                className="min-h-[44px] rounded-lg bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Confirm Full Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[44px] rounded-lg border border-slate-700 px-3 text-xs text-slate-300"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
