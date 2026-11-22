import React, { useState } from 'react';
import { Send, Sparkles, X } from 'lucide-react';
import { Difficulty, PuzzleSpec, SkillCategory } from '../game/types';
import { askArchitectHint, generateArchitectPuzzle } from '../services/architectApi';
import { soundEngine } from '../audio/soundEngine';

interface ArchitectPanelProps {
  puzzle: PuzzleSpec;
  wrongAttempts: number;
  hintsRevealed: number;
  isOpen: boolean;
  onClose: () => void;
  onLoadGeneratedPuzzle?: (puzzle: PuzzleSpec) => void;
  skillSummary: string;
}

export const ArchitectPanel: React.FC<ArchitectPanelProps> = ({
  puzzle,
  wrongAttempts,
  hintsRevealed,
  isOpen,
  onClose,
  onLoadGeneratedPuzzle,
  skillSummary,
}) => {
  const [messages, setMessages] = useState<Array<{ role: 'architect' | 'player'; text: string }>>([
    {
      role: 'architect',
      text: 'I am The Architect. Describe where your reasoning stalls, and I will illuminate the structure without spoiling the answer.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [genCategory, setGenCategory] = useState<SkillCategory>('math');
  const [genDifficulty, setGenDifficulty] = useState<Difficulty>('medium');

  if (!isOpen) return null;

  const sendQuestion = async (promptText?: string) => {
    const q = (promptText ?? input).trim();
    if (!q || loading) return;
    soundEngine.playClick();
    setInput('');
    setMessages((prev) => [...prev, { role: 'player', text: q }]);
    setLoading(true);

    const res = await askArchitectHint({
      puzzle,
      playerMessage: q,
      wrongAttempts,
      hintsRevealed,
    });

    setLoading(false);
    if (res.error) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'architect',
          text: `${res.error} You can still use the chamber's built-in 3-tier Hint system anytime.`,
        },
      ]);
    } else if (res.reply) {
      setMessages((prev) => [...prev, { role: 'architect', text: res.reply! }]);
    }
  };

  const handleSynthesize = async () => {
    if (loading || !onLoadGeneratedPuzzle) return;
    soundEngine.playClick();
    setLoading(true);
    setMessages((prev) => [
      ...prev,
      {
        role: 'architect',
        text: `Synthesizing a validated ${genDifficulty} ${genCategory} chamber calibrated to your profile…`,
      },
    ]);

    const res = await generateArchitectPuzzle({
      category: genCategory,
      difficulty: genDifficulty,
      playerSkillSummary: skillSummary,
    });

    setLoading(false);
    if (res.error || !res.puzzle) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'architect',
          text: res.error || 'Synthesis did not pass verification. Try again or enter Endless Mode.',
        },
      ]);
    } else {
      setMessages((prev) => [
        ...prev,
        { role: 'architect', text: `Chamber "${res.puzzle!.title}" verified and unlocked.` },
      ]);
      onLoadGeneratedPuzzle(res.puzzle);
    }
  };

  return (
    <aside
      aria-label="The Architect AI Guidance"
      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l border-slate-800 bg-[#0B0E17] shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
        <div className="flex items-center gap-3">
          <img
            src="/src/assets/images/architect_emblem_1795330764121.jpg"
            alt="The Architect astrolabe emblem"
            referrerPolicy="no-referrer"
            className="h-10 w-10 rounded-lg border border-slate-700 object-cover"
          />
          <div>
            <h3 className="font-display text-sm font-semibold tracking-wider text-white">
              The Architect
            </h3>
            <p className="text-xs text-slate-400">Adaptive Puzzle Master</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Architect panel"
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 text-slate-400 hover:border-slate-600 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800/80 px-5 py-3">
        {[
          "I don't understand this puzzle.",
          'Check why my logic might be off.',
          'Give me a structural clue.',
        ].map((preset) => (
          <button
            key={preset}
            type="button"
            disabled={loading}
            onClick={() => sendQuestion(preset)}
            className="rounded-md border border-slate-800 bg-[#121726] px-2.5 py-1.5 text-xs text-slate-300 hover:border-indigo-400 hover:text-white"
          >
            {preset}
          </button>
        ))}
      </div>

      {/* Conversation */}
      <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`rounded-lg px-4 py-3 text-sm leading-relaxed ${
              m.role === 'architect'
                ? 'border border-indigo-500/25 bg-[#101627] text-slate-200'
                : 'ml-6 border border-slate-700 bg-[#171E31] text-indigo-100'
            }`}
          >
            <div className="mb-1 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              {m.role === 'architect' ? 'The Architect' : 'You'}
            </div>
            {m.text}
          </div>
        ))}
        {loading && <div className="text-xs text-indigo-300">Analyzing chamber geometry…</div>}
      </div>

      {/* Optional AI Synthesis Bar */}
      {onLoadGeneratedPuzzle && (
        <div className="border-t border-slate-800 bg-[#0D111C] px-5 py-3">
          <div className="mb-2 text-xs font-medium text-slate-400">
            Generate Custom AI Chamber (Validated)
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="Synthesize category"
              value={genCategory}
              onChange={(e) => setGenCategory(e.target.value as SkillCategory)}
              className="min-h-[38px] rounded-md border border-slate-700 bg-[#121827] px-2.5 text-xs text-slate-200"
            >
              <option value="math">Number Sequence</option>
              <option value="crypto">Cipher Wheel</option>
              <option value="logic">Logic Doors</option>
            </select>
            <select
              aria-label="Synthesize difficulty"
              value={genDifficulty}
              onChange={(e) => setGenDifficulty(e.target.value as Difficulty)}
              className="min-h-[38px] rounded-md border border-slate-700 bg-[#121827] px-2.5 text-xs text-slate-200"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
            <button
              type="button"
              disabled={loading}
              onClick={handleSynthesize}
              className="flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-md bg-indigo-500/20 border border-indigo-400/50 px-3 text-xs font-semibold text-indigo-100 hover:bg-indigo-500/30 disabled:opacity-40"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Generate</span>
            </button>
          </div>
        </div>
      )}

      {/* Message Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuestion();
        }}
        className="flex items-center gap-2 border-t border-slate-800 p-4"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask The Architect..."
          aria-label="Ask The Architect"
          className="min-h-[44px] flex-1 rounded-lg border border-slate-700 bg-[#111726] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send message to The Architect"
          className="flex h-11 w-11 items-center justify-center rounded-lg bg-indigo-500 text-white hover:bg-indigo-400 disabled:opacity-40"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </aside>
  );
};
