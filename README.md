# MindMaze

> *"Think differently. Escape intelligently."*

An adaptive AI-powered puzzle adventure where players awaken inside a mysterious 10-world labyrinth and solve progressively challenging puzzles across logic, memory, pattern recognition, mathematics, cryptography, observation, spatial reasoning, and lateral thinking.

## Features

- **10 Worlds · 50 Handcrafted Chambers · 5 Multi-Stage Bosses · 4 Secret Rooms · Final Core Challenge**
- **15+ Interactive Mechanics**: Symbol sequences, truth/lie doors, coupled XOR switch relays, deduction ordering boards, geometric 3×3 pattern matrices, timed audio-visual memory sequences, constellation memory grids, before/after observation scenes, rotating Caesar cipher wheels, rotary combination locks, spatial prism alignment, node-connect circuits, magic math squares, and inspectable lateral chambers.
- **The Architect (Gemini API)**: Server-side AI puzzle master powered by `@google/genai` (`gemini-4-hydrogen`) for Socratic non-spoiler hints, post-solve debriefs, and validated custom chamber generation.
- **Deterministic Validation & Generators**: Seeded procedural generators for Daily MindMaze, Endless Mode, Practice Mode, and 60-second Challenge Mode, all verified via `validatePuzzleSpec()`.
- **Adaptive Difficulty & Skill Radar**: Tracks gameplay performance across 8 cognitive puzzle domains (strictly gameplay metrics, not real-world IQ) and dynamically calibrates future chamber complexity.
- **Persistence**: Full `localStorage` demo persistence out of the box, with optional Supabase sync (`supabase/schema.sql`).

## Project Structure

- `server.ts` — Express server + Vite middleware + Gemini API proxy (`/api/architect/*`)
- `src/game/` — Decoupled puzzle engine (`types.ts`, `worlds.ts`, `generators.ts`, `validator.ts`, `scoring.ts`, `achievements.ts`, `engine.test.ts`)
- `src/audio/soundEngine.ts` — Procedural Web Audio synthesizer
- `src/services/` — Persistence (`localStorage` + optional Supabase) and Architect API client
- `src/components/` — Title screen, interactive mechanics (`mechanics/`), Puzzle Chamber, Maze Map, Architect Drawer, Stats & Skill Radar, Leaderboards, Achievements, Settings

## Local Development

```bash
npm install
cp .env.example .env
# Add GEMINI_API_KEY in .env (optional: add VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY)
npm run dev
```

Run unit tests for puzzle validation, scoring, and generators:

```bash
npx --yes tsx --test src/game/engine.test.ts
```

## Build & Production Start

```bash
npm run build
npm start
```
