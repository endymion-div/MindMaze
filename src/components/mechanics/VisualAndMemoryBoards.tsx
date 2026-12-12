import React, { useEffect, useRef, useState } from 'react';
import { Eye, Play, RotateCw } from 'lucide-react';
import { PuzzleSpec } from '../../game/types';
import { GeometryIcon, PatternCellGraphic } from './ShapeGlyph';
import { soundEngine } from '../../audio/soundEngine';

interface MechanicProps {
  puzzle: PuzzleSpec;
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
}

export const PatternMatrixBoard: React.FC<MechanicProps> = ({ puzzle, value, onChange, disabled }) => {
  const { matrixCells = [], matrixOptions = [] } = puzzle.payload;

  return (
    <div className="space-y-6">
      <div className="mx-auto grid max-w-xs grid-cols-3 gap-2.5 rounded-xl border border-slate-800 bg-[#0D121E] p-3.5">
        {matrixCells.map((cell, idx) => (
          <div
            key={idx}
            className={`flex h-20 items-center justify-center rounded-lg border ${
              cell === null
                ? 'border-amber-400/70 border-dashed bg-amber-500/10 text-amber-200'
                : 'border-slate-800 bg-[#131A2C]'
            }`}
          >
            {cell ? (
              <PatternCellGraphic cell={cell} size={56} />
            ) : value !== '' && matrixOptions[Number(value)] ? (
              <PatternCellGraphic cell={matrixOptions[Number(value)]} size={56} />
            ) : (
              <span className="font-mono-num text-xl font-bold">?</span>
            )}
          </div>
        ))}
      </div>

      <div>
        <div className="mb-2.5 text-xs font-medium tracking-wider text-slate-400 uppercase">
          Select Missing Tile
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {matrixOptions.map((opt, idx) => {
            const selected = value === String(idx);
            return (
              <button
                key={idx}
                type="button"
                disabled={disabled}
                onClick={() => {
                  soundEngine.playClick();
                  onChange(String(idx));
                }}
                aria-label={`Pattern option ${idx + 1}: ${opt.count} ${opt.shape}`}
                className={`flex min-h-[76px] flex-col items-center justify-center rounded-xl border p-3 transition-all duration-150 ${
                  selected
                    ? 'border-indigo-400 bg-indigo-500/20 ring-2 ring-indigo-400/40'
                    : 'border-slate-800 bg-[#111726] hover:border-slate-600'
                }`}
              >
                <PatternCellGraphic cell={opt} size={52} />
                <span className="mt-1 text-[11px] text-slate-400">Option {idx + 1}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const MemorySequenceBoard: React.FC<MechanicProps> = ({ puzzle, onChange, disabled }) => {
  const { memoryItems = [], symbolOptions = ['▲', '●', '■', '◆', '★'], revealDurationMs = 2800 } =
    puzzle.payload;

  const [phase, setPhase] = useState<'showing' | 'input'>('showing');
  const [activeFlashIdx, setActiveFlashIdx] = useState<number>(-1);
  const [entered, setEntered] = useState<string[]>([]);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const playReveal = () => {
    clearTimers();
    setPhase('showing');
    setEntered([]);
    onChange('');
    setActiveFlashIdx(-1);

    const stepMs = Math.max(380, Math.floor(revealDurationMs / Math.max(1, memoryItems.length)));
    memoryItems.forEach((item, idx) => {
      const id = window.setTimeout(() => {
        setActiveFlashIdx(idx);
        soundEngine.playMemoryTone(item.toneIndex);
      }, idx * stepMs + 150);
      timersRef.current.push(id);
    });

    const endId = window.setTimeout(() => {
      setActiveFlashIdx(-1);
      setPhase('input');
    }, memoryItems.length * stepMs + 500);
    timersRef.current.push(endId);
  };

  useEffect(() => {
    playReveal();
    return () => clearTimers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puzzle.id]);

  const appendSymbol = (sym: string, idx: number) => {
    if (disabled || phase === 'showing') return;
    if (entered.length >= memoryItems.length) return;
    soundEngine.playMemoryTone(idx);
    const next = [...entered, sym];
    setEntered(next);
    onChange(next.join(' '));
  };

  const clearInput = () => {
    soundEngine.playClick();
    setEntered([]);
    onChange('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-medium tracking-wider text-slate-400 uppercase">
          {phase === 'showing' ? 'Observe & Listen Carefully…' : `Recall ${memoryItems.length} Glyphs in Order`}
        </span>
        <button
          type="button"
          disabled={disabled || phase === 'showing'}
          onClick={playReveal}
          className="flex min-h-[40px] items-center gap-2 rounded-md border border-slate-700 bg-[#141B2D] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-indigo-400 disabled:opacity-40"
        >
          <Play className="h-3.5 w-3.5" />
          Replay Pulse
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 rounded-xl border border-slate-800 bg-[#0D121E] p-5">
        {memoryItems.map((item, idx) => {
          const isLit = phase === 'showing' && activeFlashIdx === idx;
          const userSym = entered[idx];
          return (
            <div
              key={item.id}
              className={`flex h-14 w-14 items-center justify-center rounded-lg border text-2xl transition-all duration-150 ${
                isLit
                  ? 'scale-105 border-amber-300 bg-amber-500/25 text-amber-100 shadow-[0_0_24px_rgba(245,158,11,0.35)]'
                  : phase === 'showing'
                    ? 'border-slate-800 bg-[#121827] text-slate-700'
                    : userSym
                      ? 'border-indigo-400 bg-indigo-500/20 text-white'
                      : 'border-slate-800 border-dashed bg-[#101522] text-slate-600'
              }`}
            >
              {phase === 'showing' ? (isLit ? item.symbol : '·') : userSym ?? '·'}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2.5">
          {symbolOptions.map((sym, idx) => (
            <button
              key={sym}
              type="button"
              disabled={disabled || phase === 'showing'}
              onClick={() => appendSymbol(sym, idx)}
              aria-label={`Input glyph ${sym}`}
              className="flex h-12 w-14 items-center justify-center rounded-lg border border-slate-700 bg-[#13192B] text-xl text-slate-100 hover:border-indigo-400 hover:bg-[#19223B] disabled:opacity-40"
            >
              {sym}
            </button>
          ))}
        </div>
        <button
          type="button"
          disabled={disabled || phase === 'showing' || entered.length === 0}
          onClick={clearInput}
          className="min-h-[44px] rounded-md border border-slate-700 px-3.5 text-xs font-medium text-slate-300 hover:border-slate-500 disabled:opacity-40"
        >
          Clear Sequence
        </button>
      </div>
    </div>
  );
};

export const MemoryGridBoard: React.FC<MechanicProps> = ({ puzzle, onChange, disabled }) => {
  const { gridSize = 3, activeCells = [], revealDurationMs = 2400 } = puzzle.payload;
  const [showing, setShowing] = useState(true);
  const [selected, setSelected] = useState<number[]>([]);
  const timerRef = useRef<number | null>(null);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const startReveal = () => {
    clearTimer();
    setShowing(true);
    setSelected([]);
    onChange('');
    timerRef.current = window.setTimeout(() => {
      setShowing(false);
    }, revealDurationMs);
  };

  useEffect(() => {
    startReveal();
    return () => clearTimer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puzzle.id]);

  const toggleCell = (idx: number) => {
    if (disabled || showing) return;
    soundEngine.playClick();
    const next = selected.includes(idx)
      ? selected.filter((i) => i !== idx)
      : [...selected, idx].sort((a, b) => a - b);
    setSelected(next);
    onChange(next.join(','));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium tracking-wider text-slate-400 uppercase">
          {showing
            ? 'Memorize Illuminated Plates…'
            : `Select ${activeCells.length} Plates (${selected.length}/${activeCells.length})`}
        </span>
        <button
          type="button"
          disabled={disabled || showing}
          onClick={startReveal}
          className="flex min-h-[40px] items-center gap-1.5 rounded-md border border-slate-700 bg-[#141B2D] px-3 text-xs text-slate-200 hover:border-indigo-400 disabled:opacity-40"
        >
          <Eye className="h-3.5 w-3.5" />
          Flash Again
        </button>
      </div>

      <div
        className="mx-auto grid max-w-xs gap-2.5 rounded-xl border border-slate-800 bg-[#0D121E] p-4"
        style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: gridSize * gridSize }, (_, idx) => {
          const isTarget = activeCells.includes(idx);
          const isPicked = selected.includes(idx);
          const lit = showing ? isTarget : isPicked;
          return (
            <button
              key={idx}
              type="button"
              disabled={disabled || showing}
              onClick={() => toggleCell(idx)}
              aria-label={`Floor plate ${idx + 1}`}
              className={`font-mono-num flex aspect-square min-h-[48px] items-center justify-center rounded-lg border text-xs font-semibold transition-all duration-150 ${
                lit
                  ? 'border-indigo-300 bg-indigo-500/35 text-white shadow-[0_0_18px_rgba(99,102,241,0.3)]'
                  : 'border-slate-800 bg-[#13192B] text-slate-500 hover:border-slate-600'
              }`}
            >
              {lit ? '◆' : idx + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const ObservationSceneBoard: React.FC<MechanicProps> = ({ puzzle, value, onChange, disabled }) => {
  const {
    sceneVariant,
    sceneObjects = [],
    sceneAfterObjects = [],
    observationOptions = [],
    observationInputType = 'choice',
  } = puzzle.payload;

  const [snapshot, setSnapshot] = useState<'before' | 'after'>('before');

  useEffect(() => {
    setSnapshot('before');
  }, [puzzle.id]);

  const displayedObjects =
    sceneVariant === 'changed_object' && snapshot === 'after' ? sceneAfterObjects : sceneObjects;

  return (
    <div className="space-y-5">
      {sceneVariant === 'changed_object' && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setSnapshot('before');
            }}
            className={`min-h-[40px] rounded-md border px-4 text-xs font-semibold transition-colors ${
              snapshot === 'before'
                ? 'border-indigo-400 bg-indigo-500/20 text-white'
                : 'border-slate-800 bg-[#121827] text-slate-400 hover:text-white'
            }`}
          >
            View: Before
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setSnapshot('after');
            }}
            className={`min-h-[40px] rounded-md border px-4 text-xs font-semibold transition-colors ${
              snapshot === 'after'
                ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                : 'border-slate-800 bg-[#121827] text-slate-400 hover:text-white'
            }`}
          >
            View: After
          </button>
        </div>
      )}

      <div className="relative h-64 w-full overflow-hidden rounded-xl border border-slate-800 bg-gradient-to-b from-[#0E1422] to-[#0A0E17]">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 50% 45%, rgba(99,102,241,0.35), transparent 65%)',
          }}
        />
        {displayedObjects.map((obj) => (
          <div
            key={obj.id}
            style={{
              left: `${obj.x}%`,
              top: `${obj.y}%`,
              transform: `translate(-50%, -50%) scale(${obj.scale})`,
            }}
            title={obj.label}
            className="absolute flex flex-col items-center gap-1 text-indigo-200"
          >
            <GeometryIcon kind={obj.kind} size={38} rotation={obj.rotation} />
            {obj.clockTime ? (
              <span className="font-mono-num rounded bg-[#090D16]/90 px-2 py-0.5 text-xs font-semibold text-amber-200 border border-slate-700">
                {obj.label} · {obj.clockTime}
              </span>
            ) : (
              <span className="text-[11px] text-slate-400">{obj.label}</span>
            )}
          </div>
        ))}
      </div>

      {observationInputType === 'number' ? (
        <div className="flex flex-col gap-2 sm:max-w-xs">
          <label htmlFor="obs-num" className="text-xs font-medium tracking-wider text-slate-400 uppercase">
            Enter Exact Count
          </label>
          <input
            id="obs-num"
            type="text"
            inputMode="numeric"
            disabled={disabled}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="0"
            className="font-mono-num min-h-[46px] rounded-lg border border-slate-700 bg-[#101625] px-4 text-lg text-white focus:border-indigo-400 focus:outline-none"
          />
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {observationOptions.map((opt) => {
            const selected = value === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={disabled}
                onClick={() => {
                  soundEngine.playClick();
                  onChange(opt.id);
                }}
                className={`min-h-[48px] rounded-lg border px-4 py-3 text-left text-sm font-medium transition-all ${
                  selected
                    ? 'border-indigo-400 bg-indigo-500/20 text-white'
                    : 'border-slate-800 bg-[#111726] text-slate-300 hover:border-slate-600'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const CipherWheelBoard: React.FC<MechanicProps> = ({ puzzle, value, onChange, disabled }) => {
  const { cipherMode = 'caesar', ciphertext = '', knownSample } = puzzle.payload;
  const [shift, setShift] = useState(0);

  useEffect(() => {
    setShift(0);
  }, [puzzle.id]);

  const decodeWithShift = (text: string, s: number) =>
    text
      .split('')
      .map((ch) => {
        const code = ch.charCodeAt(0) - 65;
        if (code < 0 || code > 25) return ch;
        return String.fromCharCode(((code - s + 26) % 26) + 65);
      })
      .join('');

  const livePreview = cipherMode === 'caesar' ? decodeWithShift(ciphertext, shift) : '';

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-800 bg-[#0D121E] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium tracking-wider text-slate-400 uppercase">
            Encrypted Inscription
          </span>
          {knownSample && <span className="text-xs text-amber-300">{knownSample}</span>}
        </div>
        <div className="font-mono-num mt-3 text-center text-2xl font-bold tracking-[0.28em] text-indigo-200 sm:text-3xl">
          {ciphertext}
        </div>
      </div>

      {cipherMode === 'caesar' ? (
        <div className="rounded-xl border border-slate-800 bg-[#101625] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium tracking-wider text-slate-300 uppercase">
              Interactive Cipher Dial · Shift Key: <strong className="font-mono-num text-amber-300">-{shift}</strong>
            </span>
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                soundEngine.playClick();
                onChange(livePreview);
              }}
              className="min-h-[40px] rounded-md border border-indigo-400/60 bg-indigo-500/20 px-3.5 text-xs font-semibold text-indigo-100 hover:bg-indigo-500/30"
            >
              Use Decoded Preview ({livePreview})
            </button>
          </div>
          <input
            type="range"
            min={0}
            max={25}
            value={shift}
            aria-label="Caesar shift key"
            onChange={(e) => {
              soundEngine.playTick();
              setShift(Number(e.target.value));
            }}
            className="w-full accent-indigo-400"
          />
          <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#0A0E17] px-4 py-2.5">
            <span className="text-xs text-slate-400">Live Decoded Preview</span>
            <span className="font-mono-num text-lg font-semibold tracking-[0.22em] text-emerald-300">
              {livePreview}
            </span>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-800 bg-[#101625] p-4">
          <div className="mb-2 text-xs text-slate-400 uppercase tracking-wider">Reference Table</div>
          <div className="font-mono-num grid grid-cols-6 gap-1.5 text-center text-xs text-slate-300 sm:grid-cols-13">
            {Array.from({ length: 26 }, (_, i) => (
              <div key={i} className="rounded border border-slate-800 bg-[#0B0F1A] py-1">
                <div className="text-indigo-300">{String.fromCharCode(65 + i)}</div>
                <div className="text-slate-500">{i + 1}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2 sm:max-w-sm">
        <label htmlFor="cipher-ans" className="text-xs font-medium tracking-wider text-slate-400 uppercase">
          Enter Decoded Plaintext
        </label>
        <input
          id="cipher-ans"
          type="text"
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          placeholder="TYPE DECODED WORD..."
          className="font-mono-num min-h-[46px] rounded-lg border border-slate-700 bg-[#101625] px-4 text-base tracking-widest text-white uppercase focus:border-indigo-400 focus:outline-none"
        />
      </div>
    </div>
  );
};

export const SpatialRotateBoard: React.FC<MechanicProps> = ({ puzzle, onChange, disabled }) => {
  const { spatialGridSize = 2, spatialTiles = [] } = puzzle.payload;
  const [rotations, setRotations] = useState<number[]>(() =>
    spatialTiles.map((t) => t.initialRotation),
  );

  useEffect(() => {
    const initial = spatialTiles.map((t) => t.initialRotation);
    setRotations(initial);
    onChange(initial.join(','));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puzzle.id]);

  const rotateTile = (idx: number) => {
    if (disabled) return;
    soundEngine.playClick();
    const copy = [...rotations];
    copy[idx] = (copy[idx] + 90) % 360;
    setRotations(copy);
    onChange(copy.join(','));
  };

  return (
    <div className="space-y-4">
      <div className="text-xs text-slate-400">
        Click any prism tile to rotate 90° clockwise until all conduits align eastward (→).
      </div>
      <div
        className="mx-auto grid max-w-xs gap-3 rounded-xl border border-slate-800 bg-[#0D121E] p-4"
        style={{ gridTemplateColumns: `repeat(${spatialGridSize}, minmax(0, 1fr))` }}
      >
        {spatialTiles.map((tile, idx) => {
          const rot = rotations[idx] ?? 0;
          const aligned = rot === tile.targetRotation;
          return (
            <button
              key={tile.id}
              type="button"
              disabled={disabled}
              onClick={() => rotateTile(idx)}
              aria-label={`Rotate conduit tile ${idx + 1}, currently ${rot} degrees`}
              className={`flex aspect-square min-h-[64px] flex-col items-center justify-center rounded-xl border transition-all duration-150 ${
                aligned
                  ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-200'
                  : 'border-slate-700 bg-[#131A2C] text-indigo-200 hover:border-indigo-400'
              }`}
            >
              <div
                className="text-2xl font-bold transition-transform duration-150"
                style={{ transform: `rotate(${rot}deg)` }}
              >
                →
              </div>
              <RotateCw className="mt-1 h-3 w-3 opacity-50" />
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const NodeConnectBoard: React.FC<MechanicProps> = ({ puzzle, onChange, disabled }) => {
  const { graphNodes = [], graphEdges = [], mustVisit = [] } = puzzle.payload;
  const [path, setPath] = useState<string[]>(['S']);

  useEffect(() => {
    setPath(['S']);
    onChange('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puzzle.id]);

  const isAdjacent = (a: string, b: string) =>
    graphEdges.some((e) => (e.from === a && e.to === b) || (e.from === b && e.to === a));

  const handleNodeClick = (nodeId: string) => {
    if (disabled) return;
    const current = path[path.length - 1];
    if (nodeId === current && path.length > 1) {
      soundEngine.playClick();
      const popped = path.slice(0, -1);
      setPath(popped);
      onChange('');
      return;
    }
    if (path.includes(nodeId)) return;
    if (!isAdjacent(current, nodeId)) return;

    soundEngine.playClick();
    const nextPath = [...path, nodeId];
    setPath(nextPath);

    const endReached = nodeId === 'E';
    const visitedAllRequired = mustVisit.every((req) => nextPath.includes(req));
    onChange(endReached && visitedAllRequired ? 'VALID_PATH' : '');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <span>
          Active Path: <strong className="font-mono-num text-indigo-300">{path.join(' → ')}</strong>
        </span>
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            setPath(['S']);
            onChange('');
          }}
          className="rounded border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:border-slate-500"
        >
          Clear Path
        </button>
      </div>

      <div className="relative h-64 w-full rounded-xl border border-slate-800 bg-[#0C101B]">
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          {graphEdges.map((edge, idx) => {
            const fromNode = graphNodes.find((n) => n.id === edge.from);
            const toNode = graphNodes.find((n) => n.id === edge.to);
            if (!fromNode || !toNode) return null;
            const active = path.some(
              (id, i) =>
                i < path.length - 1 &&
                ((path[i] === edge.from && path[i + 1] === edge.to) ||
                  (path[i] === edge.to && path[i + 1] === edge.from)),
            );
            return (
              <line
                key={idx}
                x1={fromNode.x}
                y1={fromNode.y}
                x2={toNode.x}
                y2={toNode.y}
                stroke={active ? '#818cf8' : '#263149'}
                strokeWidth={active ? '1.8' : '0.9'}
              />
            );
          })}
        </svg>

        {graphNodes.map((node) => {
          const inPath = path.includes(node.id);
          const isCurrent = path[path.length - 1] === node.id;
          const isMust = mustVisit.includes(node.id);
          const canStep = isAdjacent(path[path.length - 1], node.id) && !inPath;

          return (
            <button
              key={node.id}
              type="button"
              disabled={disabled}
              onClick={() => handleNodeClick(node.id)}
              style={{ left: `${node.x}%`, top: `${node.y}%`, transform: 'translate(-50%, -50%)' }}
              className={`absolute flex h-12 min-w-[48px] flex-col items-center justify-center rounded-full border px-2 text-xs font-semibold transition-all ${
                isCurrent
                  ? 'border-amber-300 bg-amber-500/30 text-white ring-2 ring-amber-400/40'
                  : inPath
                    ? 'border-indigo-400 bg-indigo-500/30 text-white'
                    : canStep
                      ? 'border-emerald-400/70 bg-[#142033] text-emerald-200 hover:scale-105'
                      : 'border-slate-700 bg-[#121827] text-slate-300'
              }`}
            >
              <span className="font-mono-num">{node.id}</span>
              {isMust && <span className="text-[9px] text-amber-300">REQ</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const MathGridBoard: React.FC<MechanicProps> = ({ puzzle, onChange, disabled }) => {
  const { mathGridSize = 3, mathCells = [], targetRowSum = 15 } = puzzle.payload;
  const editableIndices = mathCells
    .map((c, idx) => (c.value === null ? idx : -1))
    .filter((idx) => idx !== -1);

  const [inputs, setInputs] = useState<Record<number, string>>({});

  useEffect(() => {
    setInputs({});
    onChange('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puzzle.id]);

  const handleCellChange = (cellIdx: number, val: string) => {
    const clean = val.replace(/[^0-9-]/g, '').slice(0, 3);
    const next = { ...inputs, [cellIdx]: clean };
    setInputs(next);
    const ordered = editableIndices.map((idx) => next[idx] ?? '');
    onChange(ordered.every((v) => v !== '') ? ordered.join(',') : '');
  };

  return (
    <div className="space-y-4">
      <div className="text-xs text-slate-300">
        Target sum for every row and column: <strong className="font-mono-num text-amber-300">{targetRowSum}</strong>
      </div>
      <div
        className="mx-auto grid max-w-xs gap-2.5 rounded-xl border border-slate-800 bg-[#0D121E] p-4"
        style={{ gridTemplateColumns: `repeat(${mathGridSize}, minmax(0, 1fr))` }}
      >
        {mathCells.map((cell, idx) =>
          cell.value !== null ? (
            <div
              key={idx}
              className="font-mono-num flex aspect-square items-center justify-center rounded-lg border border-slate-800 bg-[#141B2D] text-xl font-bold text-slate-200"
            >
              {cell.value}
            </div>
          ) : (
            <input
              key={idx}
              type="text"
              inputMode="numeric"
              disabled={disabled}
              aria-label={`Grid cell row ${cell.row + 1} column ${cell.col + 1}`}
              value={inputs[idx] ?? ''}
              onChange={(e) => handleCellChange(idx, e.target.value)}
              placeholder="?"
              className="font-mono-num aspect-square w-full rounded-lg border border-amber-400/60 bg-[#0B101C] text-center text-xl font-bold text-amber-200 placeholder:text-amber-400/40 focus:border-indigo-400 focus:outline-none"
            />
          ),
        )}
      </div>
    </div>
  );
};

export const LateralChamberBoard: React.FC<MechanicProps> = ({ puzzle, value, onChange, disabled }) => {
  const { hotspots = [], lateralOptions = [] } = puzzle.payload;
  const [inspectedId, setInspectedId] = useState<string>(hotspots[0]?.id ?? '');

  useEffect(() => {
    setInspectedId(hotspots[0]?.id ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puzzle.id]);

  const activeSpot = hotspots.find((h) => h.id === inspectedId) ?? hotspots[0];

  return (
    <div className="space-y-5">
      <div className="relative h-56 w-full overflow-hidden rounded-xl border border-slate-800 bg-gradient-to-br from-[#101626] via-[#0B0F1A] to-[#131222]">
        {hotspots.map((spot) => {
          const active = spot.id === inspectedId;
          return (
            <button
              key={spot.id}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setInspectedId(spot.id);
              }}
              style={{ left: `${spot.x}%`, top: `${spot.y}%`, transform: 'translate(-50%, -50%)' }}
              className={`absolute min-h-[44px] rounded-lg border px-3.5 py-2 text-xs font-semibold transition-all ${
                active
                  ? 'border-amber-300 bg-amber-500/20 text-amber-100 shadow-[0_0_20px_rgba(245,158,11,0.25)]'
                  : 'border-slate-700 bg-[#141B2D]/90 text-slate-200 hover:border-indigo-400'
              }`}
            >
              Inspect: {spot.label}
            </button>
          );
        })}
      </div>

      {activeSpot && (
        <div className="rounded-lg border border-indigo-500/30 bg-[#101628] p-4 text-sm text-indigo-100">
          <div className="mb-1 text-xs font-semibold tracking-wider text-amber-300 uppercase">
            Inspection · {activeSpot.label}
          </div>
          <p className="leading-relaxed text-slate-200">{activeSpot.clue}</p>
        </div>
      )}

      <div className="space-y-2.5">
        <div className="text-xs font-medium tracking-wider text-slate-400 uppercase">
          Choose Your Action
        </div>
        {lateralOptions.map((opt) => {
          const selected = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled}
              onClick={() => {
                soundEngine.playClick();
                onChange(opt.id);
              }}
              className={`flex min-h-[48px] w-full items-center justify-between rounded-lg border px-4 py-3 text-left text-sm transition-all ${
                selected
                  ? 'border-indigo-400 bg-indigo-500/20 text-white'
                  : 'border-slate-800 bg-[#111726] text-slate-300 hover:border-slate-600'
              }`}
            >
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
