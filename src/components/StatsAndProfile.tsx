import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Flame, Save, ShieldCheck } from 'lucide-react';
import { SavedGameState, SkillCategory } from '../game/types';
import { getLevelInfo } from '../game/scoring';
import { soundEngine } from '../audio/soundEngine';

export const AVATAR_CHOICES = [
  {
    id: 'observer',
    label: 'The Observer',
    src: '/src/assets/images/avatar_observer_1795330764719.jpg',
  },
  {
    id: 'cipher',
    label: 'Cipher Seeker',
    src: '/src/assets/images/avatar_cipher_1795330764161.jpg',
  },
  {
    id: 'astrolabe',
    label: 'Astrolabe Seal',
    src: '/src/assets/images/architect_emblem_1795330764121.jpg',
  },
];

const CATEGORY_LABELS: Record<SkillCategory, string> = {
  logic: 'Logic',
  pattern: 'Pattern',
  memory: 'Memory',
  observation: 'Observation',
  spatial: 'Spatial',
  math: 'Math',
  lateral: 'Lateral',
  crypto: 'Crypto',
};

interface ProfileAndStatsProps {
  state: SavedGameState;
  mode: 'profile' | 'stats';
  onUpdateProfile: (name: string, username: string, avatarId: string) => void;
}

export const StatsAndProfile: React.FC<ProfileAndStatsProps> = ({
  state,
  mode,
  onUpdateProfile,
}) => {
  const [name, setName] = useState(state.profile.name);
  const [username, setUsername] = useState(state.profile.username);
  const [avatarId, setAvatarId] = useState(state.profile.avatarId);
  const [savedMsg, setSavedMsg] = useState(false);

  const levelInfo = getLevelInfo(state.xp);
  const solvedRecords = state.history.filter((h) => h.solved);
  const totalSolved = solvedRecords.length;
  const accuracy =
    state.totalAttempts > 0
      ? Math.round((totalSolved / state.totalAttempts) * 100)
      : totalSolved > 0
        ? 100
        : 0;
  const avgTime =
    totalSolved > 0
      ? Math.round(solvedRecords.reduce((acc, r) => acc + r.timeSeconds, 0) / totalSolved)
      : 0;
  const fastestSolve =
    totalSolved > 0 ? Math.min(...solvedRecords.map((r) => r.timeSeconds)) : 0;

  const radarData = (Object.keys(CATEGORY_LABELS) as SkillCategory[]).map((cat) => ({
    skill: CATEGORY_LABELS[cat],
    score: state.skills[cat],
    fullMark: 100,
  }));

  const sortedSkills = (Object.keys(CATEGORY_LABELS) as SkillCategory[]).sort(
    (a, b) => state.skills[b] - state.skills[a],
  );
  const bestCategory = CATEGORY_LABELS[sortedSkills[0]];
  const weakestCategory = CATEGORY_LABELS[sortedSkills[sortedSkills.length - 1]];

  const categoryBarData = (Object.keys(CATEGORY_LABELS) as SkillCategory[]).map((cat) => {
    const items = state.history.filter((h) => h.category === cat);
    const solved = items.filter((i) => i.solved).length;
    return {
      name: CATEGORY_LABELS[cat],
      solved,
      rating: state.skills[cat],
    };
  });

  const performanceTrend = state.history.slice(-12).map((item, idx) => ({
    step: `#${idx + 1}`,
    score: item.score,
    time: item.timeSeconds,
  }));

  // Last 14 days for streak calendar
  const calendarDays = Array.from({ length: 14 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (13 - idx));
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return {
      iso,
      label: d.getDate(),
      active: state.streakDates.includes(iso),
    };
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !username.trim()) return;
    soundEngine.playSuccess();
    onUpdateProfile(name.trim(), username.trim(), avatarId);
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2500);
  };

  const currentAvatar = AVATAR_CHOICES.find((a) => a.id === state.profile.avatarId) ?? AVATAR_CHOICES[0];

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6">
      {/* Top Profile Banner */}
      <div className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-slate-800 bg-[#0D121E] p-6">
        <div className="flex items-center gap-4">
          <img
            src={currentAvatar.src}
            alt={state.profile.username}
            referrerPolicy="no-referrer"
            className="h-16 w-16 rounded-xl border border-indigo-400/40 object-cover"
          />
          <div>
            <div className="flex items-center gap-2 text-xs text-indigo-300">
              <span>Level {levelInfo.level} · {levelInfo.title}</span>
            </div>
            <h2 className="font-display mt-0.5 text-2xl font-bold text-white">
              {state.profile.name} <span className="text-base font-normal text-slate-400">(@{state.profile.username})</span>
            </h2>
            <div className="mt-2 flex items-center gap-3">
              <div className="h-2 w-44 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-indigo-400 transition-all"
                  style={{ width: `${levelInfo.progressPercent}%` }}
                />
              </div>
              <span className="font-mono-num text-xs text-slate-300">
                {state.xp} XP {levelInfo.nextMinXp ? `/ ${levelInfo.nextMinXp}` : '(MAX)'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-950/20 px-4 py-3">
          <Flame className="h-5 w-5 text-amber-400" />
          <div>
            <div className="font-mono-num text-lg font-bold text-amber-200">
              {state.currentStreak} Day Thinking Streak
            </div>
            <div className="text-xs text-slate-400">
              Longest: {state.longestStreak} {state.longestStreak === 1 ? 'day' : 'days'}
            </div>
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Puzzles Solved', val: String(totalSolved) },
          { label: 'Accuracy', val: `${accuracy}%` },
          { label: 'Fastest Solve', val: fastestSolve ? `${fastestSolve}s` : '—' },
          { label: 'Avg Solve Time', val: avgTime ? `${avgTime}s` : '—' },
          { label: 'Best Score', val: String(state.bestScore) },
          { label: 'Hints Used', val: String(state.totalHintsUsed) },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-800 bg-[#0D121E] p-4"
          >
            <div className="text-xs text-slate-400">{kpi.label}</div>
            <div className="font-mono-num mt-1 text-xl font-bold text-white">{kpi.val}</div>
          </div>
        ))}
      </div>

      {/* Profile Editor + Streak Calendar */}
      {mode === 'profile' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleSave}
            className="space-y-4 rounded-2xl border border-slate-800 bg-[#0D121E] p-6"
          >
            <h3 className="font-display text-lg font-semibold text-white">Edit Explorer Profile</h3>
            <div>
              <label htmlFor="prof-name" className="mb-1.5 block text-xs text-slate-400">
                Display Name
              </label>
              <input
                id="prof-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-slate-700 bg-[#121829] px-3.5 text-sm text-white focus:border-indigo-400 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="prof-user" className="mb-1.5 block text-xs text-slate-400">
                Username
              </label>
              <input
                id="prof-user"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-slate-700 bg-[#121829] px-3.5 text-sm text-white focus:border-indigo-400 focus:outline-none"
              />
            </div>
            <div>
              <div className="mb-2 text-xs text-slate-400">Select Avatar</div>
              <div className="grid grid-cols-3 gap-3">
                {AVATAR_CHOICES.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setAvatarId(av.id)}
                    className={`flex flex-col items-center rounded-xl border p-2.5 text-xs transition-all ${
                      avatarId === av.id
                        ? 'border-indigo-400 bg-indigo-500/20 text-white'
                        : 'border-slate-800 bg-[#121829] text-slate-400 hover:border-slate-600'
                    }`}
                  >
                    <img
                      src={av.src}
                      alt={av.label}
                      referrerPolicy="no-referrer"
                      className="h-14 w-14 rounded-lg object-cover"
                    />
                    <span className="mt-1.5 font-medium">{av.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-indigo-500 px-5 text-sm font-semibold text-white hover:bg-indigo-400"
              >
                <Save className="h-4 w-4" />
                <span>Save Profile</span>
              </button>
              {savedMsg && (
                <span className="flex items-center gap-1 text-xs text-emerald-300">
                  <ShieldCheck className="h-4 w-4" /> Saved
                </span>
              )}
            </div>
          </form>

          {/* 14-Day Streak Calendar */}
          <div className="rounded-2xl border border-slate-800 bg-[#0D121E] p-6">
            <h3 className="font-display text-lg font-semibold text-white">14-Day Thinking Streak</h3>
            <p className="mt-1 text-xs text-slate-400">
              Solve at least one chamber or Daily MindMaze per day to sustain streak bonus XP.
            </p>
            <div className="mt-5 grid grid-cols-7 gap-2.5">
              {calendarDays.map((d) => (
                <div
                  key={d.iso}
                  className={`flex aspect-square flex-col items-center justify-center rounded-lg border text-xs ${
                    d.active
                      ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                      : 'border-slate-800 bg-[#121829] text-slate-500'
                  }`}
                >
                  <span className="font-mono-num font-semibold">{d.label}</span>
                  <span className="text-[10px]">{d.active ? '●' : '·'}</span>
                </div>
              ))}
            </div>
            <div className="mt-5 rounded-lg border border-slate-800 bg-[#111625] p-3.5 text-xs text-slate-300">
              <div>Unlocked Cosmetic Tier: <strong className="text-indigo-300">{levelInfo.unlockDescription}</strong></div>
              <div className="mt-1 text-slate-400">
                Strongest Domain: <strong className="text-white">{bestCategory}</strong> · Focus Area:{' '}
                <strong className="text-white">{weakestCategory}</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MindMaze Skill Profile Radar + Trend Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-[#0D121E] p-6">
          <div className="mb-1 flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-white">MindMaze Skill Profile</h3>
          </div>
          <p className="mb-4 text-xs text-slate-400">
            Gameplay performance metrics across puzzle categories only—not a measure of real-world intelligence or IQ.
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#242e47" />
                <PolarAngleAxis dataKey="skill" tick={{ fill: '#cbd5e1', fontSize: 12 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 10 }} />
                <Radar
                  name="Skill Metric"
                  dataKey="score"
                  stroke="#818cf8"
                  fill="#6366f1"
                  fillOpacity={0.35}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f1422',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0D121E] p-6">
          <h3 className="font-display text-lg font-semibold text-white">
            {mode === 'stats' && performanceTrend.length >= 2 ? 'Recent Solve Performance' : 'Domain Ratings'}
          </h3>
          <p className="mb-4 text-xs text-slate-400">
            {mode === 'stats' && performanceTrend.length >= 2
              ? 'Score trajectory across your latest solved chambers.'
              : 'Current adaptive rating across all eight cognitive puzzle categories.'}
          </p>
          <div className="h-72 w-full">
            {mode === 'stats' && performanceTrend.length >= 2 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={performanceTrend}>
                  <XAxis dataKey="step" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f1422',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#38bdf8"
                    fill="#38bdf8"
                    fillOpacity={0.2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryBarData}>
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f1422',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="rating" fill="#818cf8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
