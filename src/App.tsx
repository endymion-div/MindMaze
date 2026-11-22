import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Calendar,
  Compass,
  Flame,
  Infinity as InfinityIcon,
  Layers,
  Menu,
  Pause,
  Play,
  Settings as SettingsIcon,
  Trophy,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AppView,
  Difficulty,
  GameSettings,
  GameShellState,
  PuzzleSpec,
  SavedGameState,
  ScoreBreakdown,
  SkillCategory,
} from './game/types';
import { OPENING_NARRATION, STORY_ROOMS, WORLDS } from './game/worlds';
import {
  calculatePuzzleScore,
  calculateXpAward,
  calibrateAdaptiveOffset,
  computeStreakUpdate,
  getLevelInfo,
  resolveDifficultyWithOffset,
  updateSkillRatings,
} from './game/scoring';
import { evaluateNewAchievements } from './game/achievements';
import { generateDailyPuzzle, generateEndlessPuzzle } from './game/generators';
import {
  getTodayDateStr,
  loadGameState,
  resetGameState,
  saveGameState,
} from './services/persistence';
import { soundEngine } from './audio/soundEngine';
import { TitleScreen } from './components/TitleScreen';
import { PuzzleChamber } from './components/PuzzleChamber';
import { MazeMap } from './components/MazeMap';
import { StatsAndProfile } from './components/StatsAndProfile';
import {
  AchievementsView,
  LeaderboardView,
  PracticeLauncher,
  SettingsAndHelpView,
} from './components/MetaViews';

export default function App() {
  const [gameState, setGameState] = useState<SavedGameState>(() => loadGameState());
  const [shellState, setShellState] = useState<GameShellState>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'playing';
    }
    return 'title';
  });

  const [activeView, setActiveView] = useState<AppView>('chamber');
  const [activeRoomId, setActiveRoomId] = useState<string>(() => {
    const saved = loadGameState();
    const nextUnsolved = STORY_ROOMS.find((r) => !r.isSecret && !saved.solvedRoomIds.includes(r.id));
    return nextUnsolved ? nextUnsolved.id : 'r1';
  });

  const [showOpeningNarration, setShowOpeningNarration] = useState<boolean>(() => {
    const saved = loadGameState();
    return saved.solvedRoomIds.length === 0;
  });

  const [mode, setMode] = useState<'story' | 'daily' | 'endless' | 'practice' | 'challenge'>('story');
  const [endlessIndex, setEndlessIndex] = useState(0);
  const [practiceConfig, setPracticeConfig] = useState<{ cat: SkillCategory; diff: Difficulty; index: number }>({
    cat: 'pattern',
    diff: 'medium',
    index: 0,
  });
  const [challengeIndex, setChallengeIndex] = useState(0);
  const [customAiPuzzle, setCustomAiPuzzle] = useState<PuzzleSpec | null>(null);
  const [calibrationBanner, setCalibrationBanner] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Sync audio & body dataset state
  useEffect(() => {
    document.body.dataset.state = shellState;
  }, [shellState]);

  useEffect(() => {
    soundEngine.setEnabled(gameState.settings.soundEnabled);
    soundEngine.setAmbience(gameState.settings.ambienceEnabled && shellState === 'playing');
  }, [gameState.settings.soundEnabled, gameState.settings.ambienceEnabled, shellState]);

  useEffect(() => {
    saveGameState(gameState);
  }, [gameState]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeView, activeRoomId, mode]);

  // Global keyboard shortcuts (Escape/P pause, M mute)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape' || (e.key === 'p' || e.key === 'P')) {
        if (shellState === 'playing') {
          setShellState('paused');
          soundEngine.stopAmbience();
        } else if (shellState === 'paused') {
          setShellState('playing');
        }
      } else if (e.key === 'm' || e.key === 'M') {
        setGameState((prev) => ({
          ...prev,
          settings: { ...prev.settings, soundEnabled: !prev.settings.soundEnabled },
        }));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shellState]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3600);
  }, []);

  const currentStoryRoom = useMemo(
    () => STORY_ROOMS.find((r) => r.id === activeRoomId) ?? STORY_ROOMS[0],
    [activeRoomId],
  );

  const activePuzzle: PuzzleSpec = useMemo(() => {
    if (customAiPuzzle && activeView === 'chamber') return customAiPuzzle;
    if (mode === 'daily') {
      return generateDailyPuzzle(getTodayDateStr());
    }
    if (mode === 'endless') {
      const tier: Difficulty =
        endlessIndex < 3 ? 'easy' : endlessIndex < 7 ? 'medium' : endlessIndex < 12 ? 'hard' : 'master';
      return generateEndlessPuzzle(endlessIndex, tier);
    }
    if (mode === 'practice') {
      return generateEndlessPuzzle(practiceConfig.index, practiceConfig.diff, practiceConfig.cat);
    }
    if (mode === 'challenge') {
      const p = generateEndlessPuzzle(challengeIndex + 100, 'hard');
      return { ...p, timeLimitSeconds: 60, title: `Challenge Chamber #${challengeIndex + 1}` };
    }
    // Story mode with adaptive difficulty calibration on non-boss rooms
    const offset = gameState.adaptiveOffset[currentStoryRoom.category] ?? 0;
    const adaptedDiff = currentStoryRoom.isBoss
      ? currentStoryRoom.difficulty
      : resolveDifficultyWithOffset(currentStoryRoom.difficulty, offset);
    return { ...currentStoryRoom, difficulty: adaptedDiff };
  }, [
    customAiPuzzle,
    activeView,
    mode,
    endlessIndex,
    practiceConfig,
    challengeIndex,
    currentStoryRoom,
    gameState.adaptiveOffset,
  ]);

  const handleEnterMaze = useCallback(() => {
    setShellState('playing');
    setActiveView('chamber');
  }, []);

  const handlePuzzleSolved = useCallback(
    (result: {
      puzzle: PuzzleSpec;
      timeSeconds: number;
      hintsUsed: number;
      wrongAttempts: number;
    }): { breakdown: ScoreBreakdown; xpEarned: number; leveledUp?: string } => {
      const fastSolve = result.timeSeconds <= result.puzzle.targetTimeSeconds;
      const breakdown = calculatePuzzleScore({
        difficulty: result.puzzle.difficulty,
        timeSeconds: result.timeSeconds,
        targetTimeSeconds: result.puzzle.targetTimeSeconds,
        hintsUsed: result.hintsUsed,
        wrongAttempts: result.wrongAttempts,
      });

      const today = getTodayDateStr();
      const streakNext = computeStreakUpdate(gameState, today);
      const xpEarned = calculateXpAward({
        difficulty: result.puzzle.difficulty,
        streakDays: streakNext.currentStreak,
        isDaily: mode === 'daily',
        isBoss: result.puzzle.isBoss,
        noHints: result.hintsUsed === 0,
      });

      const prevLevel = getLevelInfo(gameState.xp);
      const nextSkills = updateSkillRatings(gameState.skills, result.puzzle.category, {
        solved: true,
        hintsUsed: result.hintsUsed,
        wrongAttempts: result.wrongAttempts,
        fastSolve,
      });

      const curOffset = gameState.adaptiveOffset[result.puzzle.category] ?? 0;
      const calibration = calibrateAdaptiveOffset(curOffset, {
        solved: true,
        hintsUsed: result.hintsUsed,
        wrongAttempts: result.wrongAttempts,
        fastSolve,
      });

      if (calibration.calibrated) {
        setCalibrationBanner(
          calibration.direction === 'up'
            ? `Difficulty calibrated: ${result.puzzle.category} complexity increased.`
            : `Difficulty calibrated: ${result.puzzle.category} chambers eased for balance.`,
        );
      } else {
        setCalibrationBanner(null);
      }

      const nextSolvedIds =
        mode === 'story' && !gameState.solvedRoomIds.includes(result.puzzle.id)
          ? [...gameState.solvedRoomIds, result.puzzle.id]
          : gameState.solvedRoomIds;

      const nextRecord = {
        puzzleId: result.puzzle.id,
        title: result.puzzle.title,
        category: result.puzzle.category,
        difficulty: result.puzzle.difficulty,
        solved: true,
        score: breakdown.total,
        xpEarned,
        timeSeconds: result.timeSeconds,
        hintsUsed: result.hintsUsed,
        attempts: result.wrongAttempts + 1,
        timestamp: new Date().toISOString(),
        mode,
      };

      let draftState: SavedGameState = {
        ...gameState,
        xp: gameState.xp + xpEarned,
        bestScore: Math.max(gameState.bestScore, breakdown.total),
        totalScore: gameState.totalScore + breakdown.total,
        ...streakNext,
        solvedRoomIds: nextSolvedIds,
        skills: nextSkills,
        adaptiveOffset: {
          ...gameState.adaptiveOffset,
          [result.puzzle.category]: calibration.nextOffset,
        },
        history: [...gameState.history, nextRecord],
        dailyCompletedDates:
          mode === 'daily'
            ? {
                ...gameState.dailyCompletedDates,
                [today]: Math.max(gameState.dailyCompletedDates[today] ?? 0, breakdown.total),
              }
            : gameState.dailyCompletedDates,
        endlessBestStreak:
          mode === 'endless'
            ? Math.max(gameState.endlessBestStreak, endlessIndex + 1)
            : gameState.endlessBestStreak,
        totalHintsUsed: gameState.totalHintsUsed + result.hintsUsed,
        totalAttempts: gameState.totalAttempts + result.wrongAttempts + 1,
      };

      const newAchs = evaluateNewAchievements(draftState);
      let bonusAchXp = 0;
      if (newAchs.length > 0) {
        bonusAchXp = newAchs.reduce((s, a) => s + a.xpReward, 0);
        draftState = {
          ...draftState,
          xp: draftState.xp + bonusAchXp,
          unlockedAchievements: [...draftState.unlockedAchievements, ...newAchs.map((a) => a.id)],
        };
        showToast(`Achievement Unlocked: ${newAchs.map((a) => a.title).join(', ')}`);
      }

      // Check Final Core Victory!
      if (result.puzzle.id === 'r50') {
        const ending =
          draftState.totalHintsUsed === 0
            ? 'transcendent'
            : draftState.xp >= 1500
              ? 'architect_heir'
              : 'escaped';
        draftState = { ...draftState, coreEnding: ending };
        setTimeout(() => setShellState('gameover'), 600);
      }

      const nextLevel = getLevelInfo(draftState.xp);
      const leveledUp =
        nextLevel.level > prevLevel.level ? `Level ${nextLevel.level} — ${nextLevel.title}` : undefined;
      if (leveledUp) {
        soundEngine.playLevelUp();
      }

      setGameState(draftState);
      return { breakdown, xpEarned: xpEarned + bonusAchXp, leveledUp };
    },
    [gameState, mode, endlessIndex, showToast],
  );

  const handleNextChamber = useCallback(() => {
    setCustomAiPuzzle(null);
    if (mode === 'endless') {
      setEndlessIndex((i) => i + 1);
      return;
    }
    if (mode === 'practice') {
      setPracticeConfig((p) => ({ ...p, index: p.index + 1 }));
      return;
    }
    if (mode === 'challenge') {
      setChallengeIndex((i) => i + 1);
      return;
    }
    if (mode === 'daily') {
      setMode('story');
      setActiveView('map');
      return;
    }

    // Advance in story mode
    const regularRooms = STORY_ROOMS.filter((r) => !r.isSecret);
    const curIdx = regularRooms.findIndex((r) => r.id === activeRoomId);
    if (curIdx >= 0 && curIdx < regularRooms.length - 1) {
      setActiveRoomId(regularRooms[curIdx + 1].id);
    } else {
      setActiveView('map');
    }
  }, [mode, activeRoomId]);

  const skillSummary = useMemo(() => {
    return Object.entries(gameState.skills)
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ');
  }, [gameState.skills]);

  const levelInfo = getLevelInfo(gameState.xp);

  // Title Screen
  if (shellState === 'title') {
    return (
      <TitleScreen
        hasSavedProgress={gameState.solvedRoomIds.length > 0}
        onStart={handleEnterMaze}
        onHowToPlay={() => {
          setShellState('playing');
          setActiveView('settings');
        }}
        onLeaderboard={() => {
          setShellState('playing');
          setActiveView('leaderboard');
        }}
        reducedMotion={gameState.settings.reducedMotion}
      />
    );
  }

  const navItems: Array<{ id: AppView; label: string; icon: React.ReactNode }> = [
    { id: 'chamber', label: 'Chamber', icon: <Play className="h-3.5 w-3.5" /> },
    { id: 'map', label: 'Maze', icon: <Compass className="h-3.5 w-3.5" /> },
    { id: 'daily', label: 'Daily', icon: <Calendar className="h-3.5 w-3.5" /> },
    { id: 'endless', label: 'Endless', icon: <InfinityIcon className="h-3.5 w-3.5" /> },
    { id: 'practice', label: 'Practice', icon: <Layers className="h-3.5 w-3.5" /> },
    { id: 'achievements', label: 'Badges', icon: <Award className="h-3.5 w-3.5" /> },
    { id: 'leaderboard', label: 'Ranks', icon: <Trophy className="h-3.5 w-3.5" /> },
    { id: 'stats', label: 'Stats', icon: <BarChart3 className="h-3.5 w-3.5" /> },
    { id: 'profile', label: 'Profile', icon: <User className="h-3.5 w-3.5" /> },
    { id: 'settings', label: 'Settings', icon: <SettingsIcon className="h-3.5 w-3.5" /> },
  ];

  const selectNav = (id: AppView) => {
    soundEngine.playClick();
    setMobileNavOpen(false);
    setCustomAiPuzzle(null);
    if (id === 'daily') {
      setMode('daily');
      setActiveView('chamber');
      return;
    }
    if (id === 'endless') {
      setMode('endless');
      setActiveView('chamber');
      return;
    }
    if (id === 'chamber' && mode !== 'story') {
      setMode('story');
    }
    setActiveView(id);
  };

  return (
    <div
      className={`min-h-screen bg-[#090B12] text-[#E8ECF4] ${
        gameState.settings.reducedMotion ? 'reduced-motion' : ''
      } ${gameState.settings.highContrast ? 'contrast-125' : ''}`}
    >
      {/* Compact Perimeter Game Command Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#090C15]/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
          {/* Brand Emblem */}
          <button
            type="button"
            onClick={() => setShellState('title')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-indigo-400"
          >
            <svg width="26" height="26" viewBox="0 0 56 56" aria-hidden="true">
              <polygon
                points="28,4 50,16 50,40 28,52 6,40 6,16"
                fill="#0D1220"
                stroke="#818cf8"
                strokeWidth="3"
              />
              <circle cx="28" cy="28" r="5" fill="#f59e0b" />
            </svg>
            <span className="font-display text-base font-bold tracking-[0.14em] text-white">
              MINDMAZE
            </span>
          </button>

          {/* Desktop Navigation */}
          <nav aria-label="Game modes and panels" className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => {
              const isCurrent =
                (item.id === 'daily' && activeView === 'chamber' && mode === 'daily') ||
                (item.id === 'endless' && activeView === 'chamber' && mode === 'endless') ||
                (item.id === 'chamber' &&
                  activeView === 'chamber' &&
                  (mode === 'story' || mode === 'practice' || mode === 'challenge')) ||
                (item.id !== 'daily' && item.id !== 'endless' && item.id !== 'chamber' && activeView === item.id);

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectNav(item.id)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    isCurrent
                      ? 'bg-indigo-500/20 text-indigo-200 border border-indigo-400/40'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Perimeter Telemetry + Utility Controls */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden items-center gap-3 text-xs sm:flex">
              <span className="font-mono-num text-indigo-300">
                Lv.{levelInfo.level} · {gameState.xp} XP
              </span>
              <span className="flex items-center gap-1 font-mono-num text-amber-300">
                <Flame className="h-3.5 w-3.5" />
                {gameState.currentStreak}d
              </span>
            </div>

            <button
              type="button"
              tabIndex={-1}
              aria-label={gameState.settings.soundEnabled ? 'Mute sound (M)' : 'Enable sound (M)'}
              onClick={(e) => {
                e.currentTarget.blur();
                setGameState((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, soundEnabled: !prev.settings.soundEnabled },
                }));
              }}
              className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-800 bg-[#111625] text-slate-300 hover:border-slate-600 hover:text-white"
            >
              {gameState.settings.soundEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-500" />
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause game (Esc)"
              onClick={(e) => {
                e.currentTarget.blur();
                setShellState('paused');
              }}
              className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-800 bg-[#111625] text-slate-300 hover:border-slate-600 hover:text-white"
            >
              <Pause className="h-4 w-4" />
            </button>

            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileNavOpen((o) => !o)}
              className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-800 bg-[#111625] text-slate-300 lg:hidden"
            >
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="border-t border-slate-800 bg-[#0B0F1A] px-4 py-3 lg:hidden">
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectNav(item.id)}
                  className="flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-800 bg-[#121829] px-3 text-xs font-medium text-slate-200"
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Achievement / Event Toast */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-xl border border-amber-400/50 bg-[#121524] px-4 py-3 text-sm font-medium text-amber-200 shadow-2xl"
        >
          {toastMsg}
        </div>
      )}

      {/* Main Content */}
      <main className="pb-12">
        {activeView === 'chamber' && (
          <>
            {showOpeningNarration && mode === 'story' && activeRoomId === 'r1' && (
              <div className="mx-auto mt-3 max-w-4xl px-4 sm:px-6">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-500/30 bg-[#0F1424] px-5 py-3">
                  <div className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                    <span className="font-semibold text-white">{OPENING_NARRATION[0]}</span>{' '}
                    <span>{OPENING_NARRATION[1]} {OPENING_NARRATION[3]}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowOpeningNarration(false)}
                    className="rounded-md border border-slate-700 px-3 py-1 text-xs text-slate-300 hover:border-slate-500 hover:text-white"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            {mode === 'story' && (
              <div className="mx-auto mt-4 max-w-4xl px-4 sm:px-6">
                <div className="text-xs text-slate-400">
                  World {activePuzzle.worldId}:{' '}
                  <strong className="text-slate-200">
                    {WORLDS.find((w) => w.id === activePuzzle.worldId)?.name}
                  </strong>
                  {' · '}
                  <span>{WORLDS.find((w) => w.id === activePuzzle.worldId)?.focus}</span>
                </div>
              </div>
            )}

            <PuzzleChamber
              puzzle={activePuzzle}
              mode={mode}
              skillSummary={skillSummary}
              calibrationBanner={calibrationBanner}
              maxHintsAllowed={mode === 'challenge' ? 1 : 3}
              onSolved={handlePuzzleSolved}
              onNext={handleNextChamber}
              onOpenMap={() => {
                setCustomAiPuzzle(null);
                setActiveView('map');
              }}
              onLoadCustomPuzzle={(gen) => {
                setCustomAiPuzzle(gen);
                setActiveView('chamber');
              }}
            />
          </>
        )}

        {activeView === 'map' && (
          <MazeMap
            solvedRoomIds={gameState.solvedRoomIds}
            discoveredSecretIds={gameState.discoveredSecretIds}
            activeRoomId={activeRoomId}
            onSelectRoom={(room) => {
              setMode('story');
              setCustomAiPuzzle(null);
              setActiveRoomId(room.id);
              setActiveView('chamber');
            }}
            onDiscoverSecret={(secret) => {
              if (!gameState.discoveredSecretIds.includes(secret.id)) {
                const updated = {
                  ...gameState,
                  discoveredSecretIds: [...gameState.discoveredSecretIds, secret.id],
                };
                const newAchs = evaluateNewAchievements(updated);
                if (newAchs.length > 0) {
                  updated.unlockedAchievements = [
                    ...updated.unlockedAchievements,
                    ...newAchs.map((a) => a.id),
                  ];
                  updated.xp += newAchs.reduce((s, a) => s + a.xpReward, 0);
                }
                setGameState(updated);
                showToast(`Secret Chamber Discovered: ${secret.title}`);
              }
              setMode('story');
              setActiveRoomId(secret.id);
              setActiveView('chamber');
            }}
          />
        )}

        {activeView === 'practice' && (
          <PracticeLauncher
            onLaunchPractice={(cat, diff) => {
              setMode('practice');
              setPracticeConfig({ cat, diff, index: Math.floor(Math.random() * 50) });
              setActiveView('chamber');
            }}
            onLaunchChallenge={() => {
              setMode('challenge');
              setChallengeIndex((c) => c + 1);
              setActiveView('chamber');
            }}
          />
        )}

        {activeView === 'achievements' && (
          <AchievementsView unlockedIds={gameState.unlockedAchievements} />
        )}

        {activeView === 'leaderboard' && <LeaderboardView state={gameState} />}

        {(activeView === 'stats' || activeView === 'profile') && (
          <StatsAndProfile
            state={gameState}
            mode={activeView}
            onUpdateProfile={(name, username, avatarId) =>
              setGameState((prev) => ({
                ...prev,
                profile: { ...prev.profile, name, username, avatarId },
              }))
            }
          />
        )}

        {activeView === 'settings' && (
          <SettingsAndHelpView
            settings={gameState.settings}
            onUpdateSettings={(next: GameSettings) =>
              setGameState((prev) => ({ ...prev, settings: next }))
            }
            onNewGame={() => {
              setGameState((prev) => ({
                ...prev,
                solvedRoomIds: [],
                discoveredSecretIds: [],
                coreEnding: undefined,
              }));
              setActiveRoomId('r1');
              setMode('story');
              setActiveView('chamber');
              setShowOpeningNarration(true);
              showToast('New Story Run started.');
            }}
            onResetProgress={() => {
              const fresh = resetGameState();
              setGameState(fresh);
              setActiveRoomId('r1');
              setMode('story');
              setActiveView('chamber');
              setShowOpeningNarration(true);
              showToast('All saved progress reset.');
            }}
          />
        )}
      </main>

      {/* Pause Modal */}
      {shellState === 'paused' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Game Paused"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-[#0D121E] p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-white">Chamber Paused</h2>
            <p className="mt-2 text-sm text-slate-400">
              Time stands still inside the MindMaze.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setShellState('playing')}
                className="min-h-[46px] rounded-lg bg-indigo-500 text-sm font-semibold text-white hover:bg-indigo-400"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={() => {
                  setShellState('playing');
                  setActiveView('map');
                }}
                className="min-h-[44px] rounded-lg border border-slate-700 bg-[#121829] text-sm font-medium text-slate-200 hover:border-slate-500"
              >
                Maze Map
              </button>
              <button
                type="button"
                onClick={() => setShellState('title')}
                className="min-h-[44px] rounded-lg border border-slate-800 text-sm text-slate-400 hover:text-white"
              >
                Return to Title Screen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Final Core Victory Modal */}
      {shellState === 'gameover' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="MindMaze Escaped"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 px-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-amber-400/50 bg-[#0E1320] p-7 text-center shadow-2xl">
            <div className="font-mono-num text-xs tracking-[0.22em] text-amber-300 uppercase">
              The Core Conquered
            </div>
            <h2 className="font-display mt-2 text-3xl font-bold text-white">
              {gameState.coreEnding === 'transcendent'
                ? 'Transcendent Escape'
                : gameState.coreEnding === 'architect_heir'
                  ? 'Heir to The Architect'
                  : 'MindMaze Escaped'}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              {gameState.coreEnding === 'transcendent'
                ? 'Without relying on a single hint, you dismantled every illusion and stepped cleanly beyond the Glass Horizon.'
                : gameState.coreEnding === 'architect_heir'
                  ? 'Your command over cipher, memory, and deduction rivals the Architect itself. The labyrinth now answers to you.'
                  : 'You solved the final Core synthesis and stepped into quiet morning light beyond the walls.'}
            </p>

            <div className="mt-6 grid grid-cols-3 gap-3 rounded-xl border border-slate-800 bg-[#0A0E17] p-4">
              <div>
                <div className="text-xs text-slate-400">Total XP</div>
                <div className="font-mono-num mt-1 text-lg font-bold text-indigo-300">
                  {gameState.xp}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Best Score</div>
                <div className="font-mono-num mt-1 text-lg font-bold text-amber-300">
                  {gameState.bestScore}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Rooms</div>
                <div className="font-mono-num mt-1 text-lg font-bold text-emerald-300">
                  {gameState.solvedRoomIds.length}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={() => {
                  setShellState('playing');
                  setMode('endless');
                  setActiveView('chamber');
                }}
                className="min-h-[46px] rounded-lg bg-indigo-500 px-6 text-sm font-semibold text-white hover:bg-indigo-400"
              >
                Play Endless Mode
              </button>
              <button
                type="button"
                onClick={() => {
                  setShellState('playing');
                  setActiveView('stats');
                }}
                className="min-h-[46px] rounded-lg border border-slate-700 bg-[#13192B] px-5 text-sm font-medium text-slate-200 hover:border-slate-500"
              >
                View Skill Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
