import { Difficulty, PuzzleSpec, SkillCategory } from '../game/types';

export async function askArchitectHint(params: {
  puzzle: PuzzleSpec;
  playerMessage: string;
  wrongAttempts: number;
  hintsRevealed: number;
}): Promise<{ reply?: string; error?: string }> {
  try {
    const res = await fetch('/api/architect/hint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await res.json()) as { reply?: string; error?: string };
    if (!res.ok) {
      return { error: data.error || 'The Architect is currently unreachable.' };
    }
    return { reply: data.reply };
  } catch {
    return { error: 'Network error while reaching The Architect.' };
  }
}

export async function requestArchitectDebrief(params: {
  puzzle: PuzzleSpec;
  timeSeconds: number;
  wrongAttempts: number;
  hintsUsed: number;
}): Promise<{ debrief?: string; error?: string }> {
  try {
    const res = await fetch('/api/architect/explain', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await res.json()) as { debrief?: string; error?: string };
    if (!res.ok) return { error: data.error };
    return { debrief: data.debrief };
  } catch {
    return { error: 'Network error during debrief.' };
  }
}

export async function generateArchitectPuzzle(params: {
  category: SkillCategory;
  difficulty: Difficulty;
  playerSkillSummary: string;
}): Promise<{ puzzle?: PuzzleSpec; error?: string }> {
  try {
    const res = await fetch('/api/architect/puzzle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await res.json()) as { puzzle?: PuzzleSpec; error?: string };
    if (!res.ok) {
      return { error: data.error || 'Puzzle synthesis failed.' };
    }
    return { puzzle: data.puzzle };
  } catch {
    return { error: 'Network error while synthesizing puzzle.' };
  }
}
