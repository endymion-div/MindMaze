import React, { useState, useEffect } from 'react';
import { ArrowDown, ArrowUp, Check, ChevronDown, ChevronUp, DoorClosed, ToggleLeft, ToggleRight } from 'lucide-react';
import { PuzzleSpec } from '../../game/types';
import { soundEngine } from '../../audio/soundEngine';

interface MechanicProps {
  puzzle: PuzzleSpec;
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
}

export const SymbolSequenceBoard: React.FC<MechanicProps> = ({ puzzle, value, onChange, disabled }) => {
  const { legend = [], sequence = [], symbolOptions = [] } = puzzle.payload;

  return (
    <div className="space-y-6">
      {legend.length > 0 && (
        <div className="rounded-lg border border-slate-800/80 bg-[#0E1320] p-4">
          <div className="mb-2.5 text-xs font-medium tracking-wider text-slate-400 uppercase">
            Door Legend
          </div>
          <div className="flex flex-wrap gap-3">
            {legend.map((entry) => (
              <div
                key={entry.symbol}
                className="flex items-center gap-2.5 rounded-md border border-slate-800 bg-[#13192B] px-3.5 py-2 text-sm"
              >
                <span className="text-xl text-indigo-300">{entry.symbol}</span>
                <span className="text-slate-500">→</span>
                <span className="font-mono-num font-semibold text-amber-300">{entry.value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-lg border border-slate-800/80 bg-[#0D111C] p-5">
        <div className="mb-3 text-xs font-medium tracking-wider text-slate-400 uppercase">
          Sequence Engraved on Door
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {sequence.map((tok, i) => {
            const isSlot = tok === '?';
            const display = isSlot && value ? value : tok;
            return (
              <div
                key={i}
                className={`flex h-14 w-14 items-center justify-center rounded-lg border text-2xl transition-all duration-150 ${
                  isSlot
                    ? value
                      ? 'border-indigo-400 bg-indigo-500/20 text-indigo-100 shadow-[0_0_20px_rgba(99,102,241,0.2)]'
                      : 'border-amber-400/70 border-dashed bg-amber-500/10 text-amber-300'
                    : 'border-slate-800 bg-[#141B2D] text-slate-100'
                }`}
              >
                {display}
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <div className="mb-2.5 text-xs font-medium tracking-wider text-slate-400 uppercase">
          Select Missing Symbol
        </div>
        <div className="grid grid-cols-3 gap-3 sm:flex sm:flex-wrap">
          {symbolOptions.map((sym) => {
            const selected = value === sym;
            return (
              <button
                key={sym}
                type="button"
                disabled={disabled}
                onClick={() => {
                  soundEngine.playClick();
                  onChange(sym);
                }}
                aria-label={`Select symbol ${sym}`}
                className={`flex min-h-[56px] min-w-[76px] items-center justify-center rounded-lg border text-2xl transition-all duration-150 focus-visible:outline-2 focus-visible:outline-indigo-400 ${
                  selected
                    ? 'border-indigo-400 bg-indigo-500/25 text-white ring-2 ring-indigo-400/40'
                    : 'border-slate-800 bg-[#121827] text-slate-200 hover:border-slate-600 hover:bg-[#182035]'
                }`}
              >
                {sym}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const LogicDoorsBoard: React.FC<MechanicProps> = ({ puzzle, value, onChange, disabled }) => {
  const { doors = [], truthRule } = puzzle.payload;

  return (
    <div className="space-y-5">
      {truthRule && (
        <div className="rounded-md border border-indigo-500/30 bg-indigo-950/25 px-4 py-3 text-sm text-indigo-200">
          Rule: <span className="font-semibold text-white">{truthRule}</span>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-3">
        {doors.map((door) => {
          const selected = value.toUpperCase() === door.id.toUpperCase();
          return (
            <button
              key={door.id}
              type="button"
              disabled={disabled}
              onClick={() => {
                soundEngine.playClick();
                onChange(door.id);
              }}
              className={`group flex flex-col items-start justify-between rounded-xl border p-5 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-indigo-400 ${
                selected
                  ? 'border-indigo-400 bg-indigo-500/15 ring-2 ring-indigo-400/35'
                  : 'border-slate-800 bg-[#101625] hover:border-slate-600 hover:bg-[#151D31]'
              }`}
            >
              <div className="mb-3 flex w-full items-center justify-between">
                <div className="flex items-center gap-2">
                  <DoorClosed className={`h-5 w-5 ${selected ? 'text-indigo-300' : 'text-slate-400'}`} />
                  <span className="font-display text-base font-semibold text-slate-100">{door.label}</span>
                </div>
                {door.engraving && (
                  <span className="font-mono-num text-xs text-slate-500">{door.engraving}</span>
                )}
              </div>
              <p className="text-sm leading-relaxed text-slate-300">“{door.statement}”</p>
              <div className="mt-4 flex w-full items-center justify-between border-t border-slate-800/80 pt-3 text-xs">
                <span className={selected ? 'font-semibold text-indigo-300' : 'text-slate-500'}>
                  {selected ? 'Selected Passage' : 'Choose this door'}
                </span>
                {selected && <Check className="h-4 w-4 text-indigo-300" />}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const SwitchBoardMechanic: React.FC<MechanicProps> = ({ puzzle, onChange, disabled }) => {
  const { switches = [], targetIndicators = [], circuitRule = 'exact_mask', linkedPairs = [] } =
    puzzle.payload;

  const [states, setStates] = useState<boolean[]>(() => switches.map((s) => Boolean(s.initial)));

  useEffect(() => {
    const initial = switches.map((s) => Boolean(s.initial));
    setStates(initial);
    onChange(initial.map((b) => (b ? '1' : '0')).join(''));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puzzle.id]);

  const handleToggle = (idx: number) => {
    if (disabled) return;
    soundEngine.playClick();
    const next = [...states];
    next[idx] = !next[idx];
    if (circuitRule === 'linked_xor') {
      for (const [a, b] of linkedPairs) {
        if (a === idx && b < next.length) next[b] = !next[b];
      }
    }
    setStates(next);
    onChange(next.map((b) => (b ? '1' : '0')).join(''));
  };

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-slate-800 bg-[#0D121E] p-4">
        <div className="mb-2 text-xs font-medium tracking-wider text-slate-400 uppercase">
          Target Circuit State
        </div>
        <div className="flex flex-wrap gap-3">
          {targetIndicators.map((ind, idx) => {
            const targetIsOn = puzzle.payload.targetMask?.[idx];
            const matches = targetIsOn !== undefined && states[idx] === targetIsOn;
            return (
              <div
                key={idx}
                className={`flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium ${
                  matches
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : 'border-slate-800 bg-[#141A29] text-slate-300'
                }`}
              >
                <span>{ind}</span>
                <span className="font-mono-num text-[11px] text-slate-400">
                  [{matches ? 'MATCH' : 'PENDING'}]
                </span>
              </div>
            );
          })}
        </div>
        {circuitRule === 'linked_xor' && (
          <p className="mt-2.5 text-xs text-amber-300/90">
            Coupled Wiring: flipping a switch also toggles its immediate right neighbor.
          </p>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {switches.map((sw, idx) => {
          const isOn = states[idx] ?? false;
          return (
            <button
              key={sw.id}
              type="button"
              disabled={disabled}
              onClick={() => handleToggle(idx)}
              className={`flex min-h-[76px] flex-col justify-between rounded-xl border p-4 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-indigo-400 ${
                isOn
                  ? 'border-amber-400/70 bg-amber-500/15 text-amber-100'
                  : 'border-slate-800 bg-[#111726] text-slate-300 hover:border-slate-600'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span className="text-sm font-semibold">{sw.label}</span>
                {isOn ? (
                  <ToggleRight className="h-6 w-6 text-amber-300" />
                ) : (
                  <ToggleLeft className="h-6 w-6 text-slate-500" />
                )}
              </div>
              <div className="mt-2 font-mono-num text-xs tracking-wider uppercase">
                State: {isOn ? 'ACTIVE (1)' : 'DORMANT (0)'}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const DeductionOrderBoard: React.FC<MechanicProps> = ({ puzzle, onChange, disabled }) => {
  const { items = [], clues = [] } = puzzle.payload;
  const [order, setOrder] = useState<string[]>(() => items.map((i) => i.id));

  useEffect(() => {
    const initial = items.map((i) => i.id);
    setOrder(initial);
    onChange(initial.join(','));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puzzle.id]);

  const move = (idx: number, dir: -1 | 1) => {
    if (disabled) return;
    const target = idx + dir;
    if (target < 0 || target >= order.length) return;
    soundEngine.playClick();
    const copy = [...order];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setOrder(copy);
    onChange(copy.join(','));
  };

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-slate-800 bg-[#0D121E] p-4">
        <div className="mb-2 text-xs font-medium tracking-wider text-slate-400 uppercase">
          Deduction Clues
        </div>
        <ul className="space-y-1.5 text-sm text-slate-200">
          {clues.map((c, i) => (
            <li key={i} className="flex gap-2">
              <span className="font-mono-num text-indigo-400">{i + 1}.</span>
              <span>{c}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-2.5">
        {order.map((id, idx) => {
          const item = items.find((it) => it.id === id);
          return (
            <div
              key={id}
              className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#121828] px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <span className="font-mono-num flex h-7 w-7 items-center justify-center rounded bg-slate-800 text-xs font-semibold text-indigo-300">
                  #{idx + 1}
                </span>
                {item?.symbol && <span className="text-lg text-amber-300">{item.symbol}</span>}
                <span className="text-sm font-medium text-slate-100">{item?.label ?? id}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={disabled || idx === 0}
                  onClick={() => move(idx, -1)}
                  aria-label={`Move ${item?.label ?? id} up`}
                  className="flex h-10 w-10 items-center justify-center rounded border border-slate-700 bg-[#172036] text-slate-200 hover:border-indigo-400 disabled:opacity-30"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={disabled || idx === order.length - 1}
                  onClick={() => move(idx, 1)}
                  aria-label={`Move ${item?.label ?? id} down`}
                  className="flex h-10 w-10 items-center justify-center rounded border border-slate-700 bg-[#172036] text-slate-200 hover:border-indigo-400 disabled:opacity-30"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const NumberSequenceBoard: React.FC<MechanicProps> = ({ puzzle, value, onChange, disabled }) => {
  const { numbers = [] } = puzzle.payload;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-center gap-3 rounded-lg border border-slate-800 bg-[#0D121E] p-5">
        {numbers.map((num, idx) => {
          const isTarget = num === '?';
          return (
            <div
              key={idx}
              className={`font-mono-num flex h-14 min-w-[56px] items-center justify-center rounded-lg border px-3 text-lg font-semibold ${
                isTarget
                  ? 'border-amber-400/70 border-dashed bg-amber-500/10 text-amber-200'
                  : 'border-slate-800 bg-[#13192B] text-slate-100'
              }`}
            >
              {isTarget && value ? value : num}
            </div>
          );
        })}
      </div>

      <div className="flex flex-col gap-2 sm:max-w-xs">
        <label htmlFor="num-seq-input" className="text-xs font-medium tracking-wider text-slate-400 uppercase">
          Enter Missing Value
        </label>
        <input
          id="num-seq-input"
          type="text"
          inputMode="numeric"
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Type number..."
          className="font-mono-num min-h-[46px] rounded-lg border border-slate-700 bg-[#101625] px-4 py-2.5 text-lg text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
        />
      </div>
    </div>
  );
};

export const NumberLockBoard: React.FC<MechanicProps> = ({ puzzle, onChange, disabled }) => {
  const { lockDigits = 3, lockClues = [] } = puzzle.payload;
  const [digits, setDigits] = useState<number[]>(() => Array(lockDigits).fill(0));

  useEffect(() => {
    const fresh = Array(lockDigits).fill(0);
    setDigits(fresh);
    onChange(fresh.join(''));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puzzle.id, lockDigits]);

  const stepDigit = (idx: number, delta: 1 | -1) => {
    if (disabled) return;
    soundEngine.playTick();
    const copy = [...digits];
    copy[idx] = (copy[idx] + delta + 10) % 10;
    setDigits(copy);
    onChange(copy.join(''));
  };

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-slate-800 bg-[#0D121E] p-4">
        <div className="mb-2 text-xs font-medium tracking-wider text-slate-400 uppercase">
          Engraved Lock Clues
        </div>
        <ul className="space-y-1.5 text-sm text-slate-200">
          {lockClues.map((clue, idx) => (
            <li key={idx} className="flex gap-2.5">
              <span className="font-mono-num text-amber-300">0{idx + 1}.</span>
              <span>{clue}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4">
        {digits.map((digit, idx) => (
          <div
            key={idx}
            className="flex flex-col items-center rounded-xl border border-slate-800 bg-[#111726] p-2.5"
          >
            <button
              type="button"
              disabled={disabled}
              onClick={() => stepDigit(idx, 1)}
              aria-label={`Increase digit ${idx + 1}`}
              className="flex h-11 w-14 items-center justify-center rounded-md text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <ChevronUp className="h-5 w-5" />
            </button>
            <div className="font-mono-num my-1 flex h-14 w-14 items-center justify-center rounded-lg border border-amber-400/40 bg-[#090D16] text-2xl font-bold text-amber-200">
              {digit}
            </div>
            <button
              type="button"
              disabled={disabled}
              onClick={() => stepDigit(idx, -1)}
              aria-label={`Decrease digit ${idx + 1}`}
              className="flex h-11 w-14 items-center justify-center rounded-md text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <ChevronDown className="h-5 w-5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
