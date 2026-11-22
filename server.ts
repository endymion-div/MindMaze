import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { validatePuzzleSpec } from './src/game/validator';
import { Difficulty, PuzzleSpec, SkillCategory } from './src/game/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const aiReady = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY',
    );
    res.json({ ok: true, aiConfigured: aiReady });
  });

  // The Architect: Socratic Hint / Dialogue
  app.post('/api/architect/hint', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'The Architect AI link requires GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const { puzzle, playerMessage, wrongAttempts, hintsRevealed } = req.body as {
      puzzle?: Partial<PuzzleSpec>;
      playerMessage?: string;
      wrongAttempts?: number;
      hintsRevealed?: number;
    };

    if (!puzzle || !puzzle.title || !puzzle.prompt) {
      return res.status(400).json({ error: 'Puzzle context is required.' });
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Puzzle Title: ${puzzle.title}
Category: ${puzzle.category} (${puzzle.difficulty})
Prompt: ${puzzle.prompt}
Player wrong attempts so far: ${wrongAttempts ?? 0}
Hints already revealed: ${hintsRevealed ?? 0}
Known solution (DO NOT reveal directly): ${puzzle.solution}
Underlying explanation: ${puzzle.explanation}
Player asks: "${playerMessage || 'I need subtle guidance without spoiling the answer.'}"`,
        config: {
          systemInstruction:
            'You are The Architect, the mysterious, calm, intelligent creator of MindMaze. Guide the player using Socratic clues (2-4 concise sentences). NEVER state the final answer directly or spell out the solution code. Encourage observation, pattern comparison, or elimination.',
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        return res.status(502).json({ error: 'The Architect returned an empty transmission.' });
      }
      return res.json({ reply });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Architect communication failed.';
      return res.status(502).json({ error: message });
    }
  });

  // The Architect: Post-solve Explanation & Mistake Analysis
  app.post('/api/architect/explain', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'The Architect AI link requires GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const { puzzle, timeSeconds, wrongAttempts, hintsUsed } = req.body as {
      puzzle?: Partial<PuzzleSpec>;
      timeSeconds?: number;
      wrongAttempts?: number;
      hintsUsed?: number;
    };

    if (!puzzle || !puzzle.title) {
      return res.status(400).json({ error: 'Puzzle context is required.' });
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Puzzle: ${puzzle.title} (${puzzle.category}, ${puzzle.difficulty})
Prompt: ${puzzle.prompt}
Solution: ${puzzle.solution}
Base Explanation: ${puzzle.explanation}
Player performance: ${timeSeconds ?? 0}s, ${wrongAttempts ?? 0} wrong attempts, ${hintsUsed ?? 0} hints used.`,
        config: {
          systemInstruction:
            'You are The Architect of MindMaze. Give a sharp 2-3 sentence analytical debrief praising or diagnosing the player’s reasoning strategy, plus one memorable insight about how this puzzle type works.',
        },
      });

      return res.json({ debrief: response.text?.trim() || puzzle.explanation });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Debrief generation failed.';
      return res.status(502).json({ error: message });
    }
  });

  // The Architect: Generate & Validate an Adaptive Puzzle
  app.post('/api/architect/puzzle', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'The Architect AI link requires GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const { category = 'math', difficulty = 'medium', playerSkillSummary } = req.body as {
      category?: SkillCategory;
      difficulty?: Difficulty;
      playerSkillSummary?: string;
    };

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Create a brand-new, unambiguous MindMaze puzzle.
Target category: ${category}
Target difficulty: ${difficulty}
Player performance context: ${playerSkillSummary || 'Balanced solver'}
Choose one of these deterministic formats:
1. "number_sequence": provide payload.numbers (array of 5 numbers + "?" at the end, e.g. [2, 6, 12, 20, 30, "?"]) and numeric string solution (e.g. "42").
2. "cipher_wheel": provide payload.ciphertext (uppercase A-Z word, 4-7 letters, Caesar shifted by shift S between 2 and 12), payload.knownSample (e.g. "A encodes to D"), and uppercase plaintext solution.
3. "logic_doors": provide 3 doors (id "A", "B", "C") where EXACTLY ONE statement is true and the solution is a single door letter ("A", "B", or "C"). Verify the truth table carefully before outputting!`,
        config: {
          systemInstruction:
            'You are The Architect puzzle synthesizer. Every puzzle MUST have one mathematically or logically unique verifiable answer, 3 progressive non-spoiler hints, and a clear explanation. Never produce ambiguous riddles.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              atmosphere: { type: Type.STRING },
              prompt: { type: Type.STRING },
              mechanic: {
                type: Type.STRING,
                description: 'Must be one of: number_sequence, cipher_wheel, logic_doors',
              },
              category: { type: Type.STRING },
              difficulty: { type: Type.STRING },
              solution: { type: Type.STRING },
              explanation: { type: Type.STRING },
              hints: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              numbers: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'For number_sequence: sequence items ending with "?"',
              },
              ciphertext: { type: Type.STRING },
              knownSample: { type: Type.STRING },
              truthRule: { type: Type.STRING },
              doors: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    label: { type: Type.STRING },
                    statement: { type: Type.STRING },
                  },
                },
              },
            },
            required: ['title', 'atmosphere', 'prompt', 'mechanic', 'solution', 'explanation', 'hints'],
          },
        },
      });

      const raw = JSON.parse(response.text || '{}');
      const mechanic =
        raw.mechanic === 'cipher_wheel' || raw.mechanic === 'logic_doors'
          ? raw.mechanic
          : 'number_sequence';

      const candidate: PuzzleSpec = {
        id: `ai_${Date.now()}`,
        worldId: 9,
        roomNumber: 99,
        title: String(raw.title || 'Architect Synthesis'),
        atmosphere: String(
          raw.atmosphere || 'The chamber reconfigures its geometry specifically for your mind.',
        ),
        prompt: String(raw.prompt || 'Solve the synthesized lock.'),
        category:
          mechanic === 'cipher_wheel'
            ? 'crypto'
            : mechanic === 'logic_doors'
              ? 'logic'
              : 'math',
        difficulty: difficulty,
        mechanic,
        payload:
          mechanic === 'number_sequence'
            ? {
                numbers: Array.isArray(raw.numbers)
                  ? raw.numbers.map((v: string) => (v === '?' ? '?' : Number(v) || v))
                  : [3, 6, 11, 18, 27, '?'],
              }
            : mechanic === 'cipher_wheel'
              ? {
                  cipherMode: 'caesar',
                  ciphertext: String(raw.ciphertext || 'RSHQ').toUpperCase(),
                  knownSample: String(raw.knownSample || 'Caesar shift cipher'),
                }
              : {
                  truthRule: String(raw.truthRule || 'Exactly ONE statement is true.'),
                  doors: Array.isArray(raw.doors)
                    ? raw.doors.map((d: { id?: string; label?: string; statement?: string }, idx: number) => ({
                        id: String(d.id || String.fromCharCode(65 + idx)).toUpperCase(),
                        label: String(d.label || `Door ${String.fromCharCode(65 + idx)}`),
                        engraving: ['I', 'II', 'III'][idx] || 'I',
                        statement: String(d.statement || ''),
                      }))
                    : [],
                },
        solution: String(raw.solution || '').trim().toUpperCase(),
        hints:
          Array.isArray(raw.hints) && raw.hints.length >= 3
            ? [String(raw.hints[0]), String(raw.hints[1]), String(raw.hints[2])]
            : [
                'Examine the structure of each element carefully.',
                'Look for an invariant rule connecting consecutive clues.',
                'Eliminate impossible candidates step by step.',
              ],
        explanation: String(raw.explanation || ''),
        targetTimeSeconds: 55,
        source: 'ai',
      };

      // Validate before returning to player!
      const validation = validatePuzzleSpec(candidate);
      if (!validation.valid) {
        return res.status(422).json({
          error: 'Synthesized puzzle failed deterministic verification.',
          details: validation.errors,
        });
      }

      // Extra cryptographic verification for Caesar cipher
      if (candidate.mechanic === 'cipher_wheel' && candidate.payload.ciphertext) {
        const cText = candidate.payload.ciphertext.replace(/[^A-Z]/g, '');
        const pText = candidate.solution.replace(/[^A-Z]/g, '');
        if (cText.length !== pText.length || cText.length < 3) {
          return res.status(422).json({
            error: 'AI cipher length mismatch rejected by puzzle validator.',
          });
        }
        const shifts = new Set(
          cText.split('').map((ch, i) => (ch.charCodeAt(0) - pText.charCodeAt(i) + 26) % 26),
        );
        if (shifts.size !== 1) {
          return res.status(422).json({
            error: 'AI cipher had inconsistent shift rejected by puzzle validator.',
          });
        }
      }

      return res.json({ puzzle: candidate });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Puzzle synthesis failed.';
      return res.status(502).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MindMaze server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MindMaze server:', err);
  process.exit(1);
});
