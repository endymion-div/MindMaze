import React, { useEffect, useRef } from 'react';
import { BookOpen, Trophy, ArrowRight } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';

interface TitleScreenProps {
  hasSavedProgress: boolean;
  onStart: () => void;
  onHowToPlay: () => void;
  onLeaderboard: () => void;
  reducedMotion?: boolean;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSavedProgress,
  onStart,
  onHowToPlay,
  onLeaderboard,
  reducedMotion,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'BUTTON' && document.activeElement?.getAttribute('data-start') !== 'true') {
          return;
        }
        e.preventDefault();
        soundEngine.playClick();
        onStart();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onStart]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reducedMotion) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const particles = Array.from({ length: 34 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.15 - Math.random() * 0.28,
      r: 1 + Math.random() * 1.8,
      alpha: 0.15 + Math.random() * 0.45,
    }));

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) {
          p.y = canvas.height + 10;
          p.x = Math.random() * canvas.width;
        }
        if (p.x < -10) p.x = canvas.width + 10;
        if (p.x > canvas.width + 10) p.x = -10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(165, 180, 252, ${p.alpha})`;
        ctx.fill();
      }
      animId = requestAnimationFrame(render);
    };
    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion]);

  return (
    <section
      className="relative flex min-h-screen w-full flex-col justify-between overflow-hidden bg-[#070910]"
      aria-label="MindMaze Title Screen"
    >
      {/* Generated Key Art Backdrop */}
      <img
        src="/src/assets/images/title_bg_1795330764836.jpg"
        alt="Obsidian geometric labyrinth chamber with distant indigo and amber light shafts"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-85"
      />

      {/* Measured contrast scrim preserving right-side architecture and calming left negative space */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(7,9,16,0.94) 0%, rgba(7,9,16,0.82) 38%, rgba(7,9,16,0.35) 75%, rgba(7,9,16,0.55) 100%)',
        }}
      />

      {/* Ambient Floating Particles */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      />

      {/* Subtle Rotating Labyrinth Astrolabe Watermark on far right */}
      <div className="pointer-events-none absolute right-[8%] top-1/2 hidden -translate-y-1/2 opacity-25 lg:block">
        <svg
          width="340"
          height="340"
          viewBox="0 0 200 200"
          className={reducedMotion ? '' : 'animate-[spin_64s_linear_infinite]'}
          aria-hidden="true"
        >
          <circle cx="100" cy="100" r="90" fill="none" stroke="#818cf8" strokeWidth="0.8" strokeDasharray="6 6" />
          <circle cx="100" cy="100" r="68" fill="none" stroke="#f59e0b" strokeWidth="0.7" />
          <polygon points="100,18 172,142 28,142" fill="none" stroke="#a5b4fc" strokeWidth="0.8" />
          <rect x="52" y="52" width="96" height="96" fill="none" stroke="#6366f1" strokeWidth="0.7" />
        </svg>
      </div>

      {/* Top safe spacer */}
      <div className="relative z-10 px-6 pt-8 sm:px-12" />

      {/* Hero Title Lockup anchored in left negative space */}
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-start px-6 py-12 sm:px-12">
        {/* Bespoke SVG Title Emblem */}
        <div className="mb-5 flex items-center gap-4">
          <svg
            width="52"
            height="52"
            viewBox="0 0 56 56"
            className="shrink-0 text-amber-300"
            aria-hidden="true"
          >
            <polygon
              points="28,4 50,16 50,40 28,52 6,40 6,16"
              fill="#0D1220"
              stroke="#818cf8"
              strokeWidth="2"
            />
            <polygon
              points="28,13 41,28 28,43 15,28"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="1.6"
            />
            <circle cx="28" cy="28" r="3.5" fill="#e0e7ff" />
          </svg>
          <span className="font-mono-num text-xs tracking-[0.26em] text-indigo-300/90 uppercase">
            Chamber I · Ten Worlds
          </span>
        </div>

        <h1 className="font-display max-w-xl text-5xl font-bold tracking-[0.14em] text-white sm:text-6xl lg:text-7xl">
          MINDMAZE
        </h1>

        <p className="mt-4 max-w-md text-lg font-medium text-indigo-200 sm:text-xl">
          Can you outthink the maze?
        </p>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
          Think differently. Escape intelligently.
        </p>

        {/* Primary & Secondary Menu Actions (<= 3 actions) */}
        <div className="mt-9 flex flex-wrap items-center gap-3.5">
          <button
            type="button"
            data-start="true"
            onClick={() => {
              soundEngine.playClick();
              onStart();
            }}
            className="inline-flex min-h-[48px] items-center gap-2.5 rounded-lg bg-indigo-500 px-7 py-3 text-sm font-semibold tracking-wide text-white shadow-[0_0_28px_rgba(99,102,241,0.35)] transition-all duration-150 hover:bg-indigo-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
          >
            <span>{hasSavedProgress ? 'Continue Maze' : 'Start Game'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onHowToPlay();
            }}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-slate-700/90 bg-[#0E1320]/85 px-5 py-3 text-sm font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white"
          >
            <BookOpen className="h-4 w-4 text-indigo-300" />
            <span>How to Play</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onLeaderboard();
            }}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-slate-700/90 bg-[#0E1320]/85 px-5 py-3 text-sm font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white"
          >
            <Trophy className="h-4 w-4 text-amber-300" />
            <span>Leaderboard</span>
          </button>
        </div>
      </div>

      {/* Single flat borderless control-hint line in bottom safe margin */}
      <div className="relative z-10 px-6 pb-6 sm:px-12">
        <p className="text-xs tracking-wide text-slate-400/90">
          Click or tap mechanisms · Enter/Space Start · H Hint · M Mute · Esc Pause
        </p>
      </div>
    </section>
  );
};
