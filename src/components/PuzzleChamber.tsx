import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  HelpCircle,
  Lock,
  LockOpen,
  MessageSquare,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { PuzzleSpec, ScoreBreakdown } from '../game/types';
import { checkPuzzleAnswer } from '../game/scoring';
import { PuzzleBoardRouter } from './mechanics/PuzzleBoardRouter';
import { soundEngine } from '../audio/soundEngine';
import { ArchitectPanel } from './ArchitectPanel';
import { requestArchitectDebrief } from '../services/architectApi';

interface PuzzleChamberProps {
  puzzle: PuzzleSpec;
  mode: 'story' | 'daily' | 'endless' | 'practice' | 'challenge';
  skillSummary: string;
  calibrationBanner?: string | null;
  onSolved: (result: {
    puzzle: PuzzleSpec;
    timeSeconds: number;
    hintsUsed: number;
    wrongAttempts: number;
  }) => { breakdown: ScoreBreakdown; xpEarned: number; leveledUp?: string };
  onNext: () => void;
  onOpenMap: () => void;
  onLoadCustomPuzzle?: (p: PuzzleSpec) => void;
  maxHintsAllowed?: number;
}

export const PuzzleChamber: React.FC<PuzzleChamberProps> = ({
  puzzle,
  mode,
  skillSummary,
  calibrationBanner,
  onSolved,
  onNext,
  onOpenMap,
  onLoadCustomPuzzle,
  maxHintsAllowed = 3,
}) => {
  const isBoss = Boolean(puzzle.isBoss && puzzle.bossStages && puzzle.bossStages.length > 0);
  const [bossStageIdx, setBossStageIdx] = useState(0);
  const activeSpec: PuzzleSpec = isBoss
    ? {
        ...puzzle.bossStages![bossStageIdx].subPuzzle,
        id: `${puzzle.id}_stage_${bossStageIdx}`,
        worldId: puzzle.worldId,
        roomNumber: puzzle.roomNumber,
      }
    : puzzle;

  const [answer, setAnswer] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [hintsRevealed, setHintsRevealed] = useState(0);
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'info'; message: string } | null>(null);
  const [solvedOutcome, setSolvedOutcome] = useState<{
    breakdown: ScoreBreakdown;
    xpEarned: number;
    leveledUp?: string;
  } | null>(null);
  const [architectOpen, setArchitectOpen] = useState(false);
  const [debrief, setDebrief] = useState<string | null>(null);
  const [timeExpired, setTimeExpired] = useState(false);
  const [resetCounter, setResetCounter] = useState(0);

  // Reset chamber state whenever puzzle changes
  useEffect(() => {
    setBossStageIdx(0);
    setAnswer('');
    setElapsed(0);
    setHintsRevealed(0);
    setWrongAttempts(0);
    setFeedback(null);
    setSolvedOutcome(null);
    setDebrief(null);
    setTimeExpired(false);
    setResetCounter(0);
  }, [puzzle.id]);

  // Timer tick
  useEffect(() => {
    if (solvedOutcome || timeExpired) return;
    const timer = window.setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 1;
        if (puzzle.timeLimitSeconds && next >= puzzle.timeLimitSeconds) {
          setTimeExpired(true);
          soundEngine.playFailure();
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [puzzle.id, puzzle.timeLimitSeconds, solvedOutcome, timeExpired]);

  // Keyboard shortcut H for Hint
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if ((e.key === 'h' || e.key === 'H') && !solvedOutcome) {
        revealNextHint();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hintsRevealed, solvedOutcome, puzzle.id, bossStageIdx]);

  const revealNextHint = () => {
    if (hintsRevealed >= maxHintsAllowed || hintsRevealed >= activeSpec.hints.length) return;
    soundEngine.playClick();
    setHintsRevealed((h) => h + 1);
  };

  const handleReset = () => {
    soundEngine.playClick();
    setAnswer('');
    setFeedback(null);
    setResetCounter((c) => c + 1);
    if (timeExpired) {
      setElapsed(0);
      setTimeExpired(false);
    }
  };

  const handleSubmit = () => {
    if (solvedOutcome || timeExpired) return;
    const isCorrect = checkPuzzleAnswer(answer, activeSpec.solution, activeSpec.acceptableAnswers);

    if (!isCorrect) {
      soundEngine.playFailure();
      setWrongAttempts((w) => w + 1);
      setFeedback({
        type: 'error',
        message: 'The lock resists that configuration. Re-examine the clues or request a hint.',
      });
      return;
    }

    // Correct! Check if Boss has more stages
    if (isBoss && bossStageIdx < puzzle.bossStages!.length - 1) {
      soundEngine.playSuccess();
      setBossStageIdx((i) => i + 1);
      setAnswer('');
      setHintsRevealed(0);
      setResetCounter(0);
      setFeedback({
        type: 'info',
        message: `Stage ${bossStageIdx + 1} cleared! Advancing to Stage ${bossStageIdx + 2}…`,
      });
      return;
    }

    // Full room solved!
    if (puzzle.isBoss) {
      soundEngine.playBossDefeated();
    } else if (puzzle.isSecret) {
      soundEngine.playSecretFound();
    } else {
      soundEngine.playDoorUnlock();
    }

    const outcome = onSolved({
      puzzle,
      timeSeconds: elapsed,
      hintsUsed: hintsRevealed,
      wrongAttempts,
    });
    setSolvedOutcome(outcome);
    setFeedback(null);

    // Optional async AI debrief (non-blocking)
    requestArchitectDebrief({
      puzzle,
      timeSeconds: elapsed,
      wrongAttempts,
      hintsUsed: hintsRevealed,
    }).then((res) => {
      if (res.debrief) setDebrief(res.debrief);
    });
  };

  const remainingTime = puzzle.timeLimitSeconds ? Math.max(0, puzzle.timeLimitSeconds - elapsed) : null;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-4 sm:px-6">
      {/* Calibration Banner */}
      {calibrationBanner && (
        <div className="mb-3 rounded-lg border border-indigo-500/35 bg-indigo-950/35 px-4 py-2 text-xs font-medium text-indigo-200">
          {calibrationBanner}
        </div>
      )}

      {/* Chamber Card */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#0D111C]/95 p-5 shadow-xl sm:p-6">
        {/* Header Metadata (Unboxed typographic separators) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="font-mono-num font-semibold text-indigo-300 uppercase">
              {puzzle.isSecret
                ? 'Secret Chamber'
                : mode === 'story'
                  ? `Room ${String(puzzle.roomNumber).padStart(2, '0')}`
                  : `${mode.toUpperCase()} MODE`}
            </span>
            <span aria-hidden="true">·</span>
            <span className="capitalize">{puzzle.category}</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize text-amber-300">{puzzle.difficulty}</span>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5 text-slate-300">
              <Clock className="h-3.5 w-3.5 text-indigo-300" />
              <span className="font-mono-num font-medium">
                {remainingTime !== null ? `${remainingTime}s left` : `${elapsed}s`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setArchitectOpen(true);
              }}
              className="flex min-h-[36px] items-center gap-1.5 rounded-md border border-indigo-500/40 bg-indigo-500/15 px-3 text-xs font-medium text-indigo-200 hover:bg-indigo-500/25"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Ask Architect</span>
            </button>
          </div>
        </div>

        {/* Boss Multi-Stage Indicator */}
        {isBoss && (
          <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-950/20 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-display text-sm font-bold tracking-wider text-amber-300">
                  {puzzle.payload.bossName}
                </div>
                <div className="text-xs text-slate-400">{puzzle.payload.bossSubtitle}</div>
              </div>
              <div className="flex items-center gap-1.5">
                {puzzle.bossStages!.map((st, idx) => (
                  <div
                    key={st.stageNumber}
                    className={`font-mono-num flex h-7 w-7 items-center justify-center rounded border text-xs font-bold ${
                      idx < bossStageIdx
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                        : idx === bossStageIdx
                          ? 'border-amber-300 bg-amber-500/25 text-white'
                          : 'border-slate-700 bg-slate-900 text-slate-500'
                    }`}
                  >
                    {idx + 1}
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-2 text-xs font-semibold text-indigo-200">
              {puzzle.bossStages![bossStageIdx].title}
            </div>
          </div>
        )}

        {/* Title & Atmosphere */}
        <div className="mt-4">
          <h2 className="font-display text-2xl font-bold tracking-wide text-white sm:text-3xl">
            {isBoss ? puzzle.bossStages![bossStageIdx].title : puzzle.title}
          </h2>
          <p className="mt-1.5 text-sm italic text-slate-400">{activeSpec.atmosphere}</p>
          <p className="mt-2 text-base leading-relaxed text-slate-100">{activeSpec.prompt}</p>
        </div>

        {/* Interactive Puzzle Mechanism Area */}
        <div className="mt-4">
          <PuzzleBoardRouter
            key={`${activeSpec.id}_${resetCounter}`}
            puzzle={activeSpec}
            value={answer}
            onChange={setAnswer}
            disabled={Boolean(solvedOutcome) || timeExpired}
          />
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            role="status"
            className={`mt-5 flex items-center gap-2.5 rounded-lg border px-4 py-3 text-sm ${
              feedback.type === 'error'
                ? 'border-rose-500/40 bg-rose-950/30 text-rose-200'
                : 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
            }`}
          >
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Timeout State */}
        {timeExpired && !solvedOutcome && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-sm text-rose-200">
            <span>Challenge timer expired before the seal yielded.</span>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-md bg-rose-500/30 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500/45"
            >
              Retry Chamber
            </button>
          </div>
        )}

        {/* Progressive 3-Tier Hints */}
        {hintsRevealed > 0 && !solvedOutcome && (
          <div className="mt-5 space-y-2 rounded-xl border border-amber-500/25 bg-[#121520] p-4">
            <div className="text-xs font-semibold tracking-wider text-amber-300 uppercase">
              Revealed Clues ({hintsRevealed}/{Math.min(maxHintsAllowed, activeSpec.hints.length)})
            </div>
            {activeSpec.hints.slice(0, hintsRevealed).map((hint, idx) => (
              <div key={idx} className="text-sm text-slate-200">
                <span className="font-mono-num mr-2 text-amber-400">Hint {idx + 1}:</span>
                {hint}
              </div>
            ))}
          </div>
        )}

        {/* Door Unlock Celebration & Score Breakdown */}
        {solvedOutcome ? (
          <div className="mt-6 rounded-xl border border-emerald-500/40 bg-gradient-to-b from-emerald-950/30 to-[#0E1522] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-emerald-400/50 bg-emerald-500/20 text-emerald-300">
                  <LockOpen className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold text-white">
                    Door Unlocked
                  </h3>
                  <p className="text-sm text-emerald-200">
                    {puzzle.storyUnlockText || 'Mechanism harmonized. The corridor ahead opens.'}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <div className="font-mono-num text-2xl font-bold text-amber-300">
                  +{solvedOutcome.breakdown.total} pts
                </div>
                <div className="font-mono-num text-xs text-indigo-300">
                  +{solvedOutcome.xpEarned} XP
                </div>
              </div>
            </div>

            {solvedOutcome.leveledUp && (
              <div className="mt-3 flex items-center gap-2 rounded-md border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200">
                <CheckCircle2 className="h-4 w-4" />
                <span>Rank Ascended: {solvedOutcome.leveledUp}</span>
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-800/80 pt-4 text-xs text-slate-300 sm:grid-cols-4">
              <div>
                Base: <span className="font-mono-num text-white">{solvedOutcome.breakdown.base}</span>
              </div>
              <div>
                Speed Bonus:{' '}
                <span className="font-mono-num text-emerald-300">+{solvedOutcome.breakdown.fastBonus}</span>
              </div>
              <div>
                No-Hint:{' '}
                <span className="font-mono-num text-emerald-300">+{solvedOutcome.breakdown.noHintBonus}</span>
              </div>
              <div>
                Multiplier:{' '}
                <span className="font-mono-num text-indigo-300">×{solvedOutcome.breakdown.multiplier}</span>
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-slate-800 bg-[#0B0F1A] p-3.5 text-sm text-slate-300">
              <span className="font-semibold text-white">Solution Logic: </span>
              {puzzle.explanation}
              {debrief && (
                <p className="mt-2 border-t border-slate-800 pt-2 text-xs text-indigo-200">
                  The Architect: “{debrief}”
                </p>
              )}
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onNext();
                }}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-indigo-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-400"
              >
                <span>Proceed Deeper</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onOpenMap}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-slate-700 bg-[#121827] px-5 py-2.5 text-sm font-medium text-slate-200 hover:border-slate-500"
              >
                <Compass className="h-4 w-4" />
                <span>Maze Map</span>
              </button>
            </div>
          </div>
        ) : (
          /* Action Controls Bar */
          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={hintsRevealed >= maxHintsAllowed || hintsRevealed >= activeSpec.hints.length}
                onClick={revealNextHint}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/20 disabled:opacity-40"
              >
                <HelpCircle className="h-4 w-4" />
                <span>
                  Hint ({hintsRevealed}/{Math.min(maxHintsAllowed, activeSpec.hints.length)})
                </span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-700 bg-[#121827] px-4 py-2 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>

              <button
                type="button"
                onClick={onOpenMap}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-700 bg-[#121827] px-4 py-2 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white"
              >
                <Compass className="h-3.5 w-3.5" />
                <span>Map</span>
              </button>
            </div>

            <button
              type="button"
              disabled={!answer || timeExpired}
              onClick={handleSubmit}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-indigo-500 px-6 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(99,102,241,0.3)] transition-all hover:bg-indigo-400 disabled:opacity-40"
            >
              <Lock className="h-4 w-4" />
              <span>{isBoss ? `Unlock Stage ${bossStageIdx + 1}` : 'Submit'}</span>
            </button>
          </div>
        )}
      </div>

      <ArchitectPanel
        puzzle={activeSpec}
        wrongAttempts={wrongAttempts}
        hintsRevealed={hintsRevealed}
        isOpen={architectOpen}
        onClose={() => setArchitectOpen(false)}
        onLoadGeneratedPuzzle={onLoadCustomPuzzle}
        skillSummary={skillSummary}
      />
    </div>
  );
};
