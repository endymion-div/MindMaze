import { PuzzleSpec, SkillCategory, Difficulty, PuzzleMechanic } from './types';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

const VALID_CATEGORIES: SkillCategory[] = [
  'logic',
  'pattern',
  'memory',
  'observation',
  'spatial',
  'math',
  'lateral',
  'crypto',
];

const VALID_DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard', 'master'];

const VALID_MECHANICS: PuzzleMechanic[] = [
  'symbol_sequence',
  'logic_doors',
  'switch_board',
  'deduction_order',
  'pattern_matrix',
  'number_sequence',
  'memory_sequence',
  'memory_grid',
  'observation_scene',
  'cipher_wheel',
  'number_lock',
  'spatial_rotate',
  'node_connect',
  'math_grid',
  'lateral_chamber',
  'boss_multistage',
];

export function validatePuzzleSpec(puzzle: Partial<PuzzleSpec> | null | undefined): ValidationResult {
  const errors: string[] = [];

  if (!puzzle || typeof puzzle !== 'object') {
    return { valid: false, errors: ['Puzzle specification is missing or not an object.'] };
  }

  if (!puzzle.title || puzzle.title.trim().length < 2) {
    errors.push('Puzzle title is required.');
  }
  if (!puzzle.prompt || puzzle.prompt.trim().length < 8) {
    errors.push('Puzzle prompt must be clear and at least 8 characters.');
  }
  if (!puzzle.category || !VALID_CATEGORIES.includes(puzzle.category)) {
    errors.push(`Invalid category: ${String(puzzle.category)}`);
  }
  if (!puzzle.difficulty || !VALID_DIFFICULTIES.includes(puzzle.difficulty)) {
    errors.push(`Invalid difficulty: ${String(puzzle.difficulty)}`);
  }
  if (!puzzle.mechanic || !VALID_MECHANICS.includes(puzzle.mechanic)) {
    errors.push(`Invalid mechanic: ${String(puzzle.mechanic)}`);
  }

  if (!Array.isArray(puzzle.hints) || puzzle.hints.length !== 3 || puzzle.hints.some((h) => !h || h.trim().length < 4)) {
    errors.push('Puzzle must provide exactly 3 non-empty progressive hints.');
  }

  if (!puzzle.explanation || puzzle.explanation.trim().length < 8) {
    errors.push('Puzzle must include a clear explanation.');
  }

  if (!puzzle.solution || puzzle.solution.trim().length === 0) {
    errors.push('Puzzle must have a verifiable non-empty solution.');
  }

  const p = puzzle.payload;
  if (!p || typeof p !== 'object') {
    errors.push('Puzzle payload is missing.');
    return { valid: false, errors };
  }

  switch (puzzle.mechanic) {
    case 'symbol_sequence': {
      if (!p.sequence || p.sequence.length < 3) errors.push('Symbol sequence requires at least 3 tokens.');
      if (!p.symbolOptions || p.symbolOptions.length < 2) errors.push('Symbol options missing.');
      if (puzzle.solution && p.symbolOptions && !p.symbolOptions.includes(puzzle.solution)) {
        errors.push('Symbol sequence solution must appear in symbolOptions.');
      }
      break;
    }
    case 'logic_doors': {
      if (!p.doors || p.doors.length < 2) errors.push('Logic doors require at least 2 doors.');
      if (puzzle.solution && p.doors && !p.doors.some((d) => d.id.toUpperCase() === puzzle.solution!.toUpperCase())) {
        errors.push('Logic doors solution must match a door ID.');
      }
      break;
    }
    case 'switch_board': {
      if (!p.switches || p.switches.length < 2) errors.push('Switch board requires at least 2 switches.');
      if (!p.targetMask || p.targetMask.length !== p.switches?.length) {
        errors.push('Switch board targetMask length must match switches count.');
      }
      break;
    }
    case 'deduction_order': {
      if (!p.items || p.items.length < 3) errors.push('Deduction order requires at least 3 items.');
      if (!p.correctOrder || p.correctOrder.length !== p.items?.length) {
        errors.push('Correct order must include every item.');
      }
      break;
    }
    case 'pattern_matrix': {
      if (!p.matrixCells || p.matrixCells.length !== 9) errors.push('Pattern matrix requires 9 cells.');
      if (!p.matrixOptions || p.matrixOptions.length < 3) errors.push('Pattern matrix requires at least 3 options.');
      if (typeof p.correctMatrixIndex !== 'number' || p.correctMatrixIndex < 0 || p.correctMatrixIndex >= (p.matrixOptions?.length ?? 0)) {
        errors.push('Pattern matrix correctMatrixIndex is out of range.');
      }
      break;
    }
    case 'number_sequence': {
      if (!p.numbers || p.numbers.length < 4) errors.push('Number sequence requires at least 4 entries.');
      if (puzzle.solution && Number.isNaN(Number(puzzle.solution))) {
        errors.push('Number sequence solution must be numeric.');
      }
      break;
    }
    case 'memory_sequence': {
      if (!p.memoryItems || p.memoryItems.length < 3) errors.push('Memory sequence requires at least 3 items.');
      break;
    }
    case 'memory_grid': {
      if (!p.gridSize || p.gridSize < 3) errors.push('Memory grid size must be >= 3.');
      if (!p.activeCells || p.activeCells.length < 2) errors.push('Memory grid requires at least 2 active cells.');
      break;
    }
    case 'observation_scene': {
      if (!p.sceneObjects || p.sceneObjects.length < 3) errors.push('Observation scene requires at least 3 objects.');
      break;
    }
    case 'cipher_wheel': {
      if (!p.ciphertext || p.ciphertext.trim().length < 3) errors.push('Ciphertext is missing.');
      break;
    }
    case 'number_lock': {
      if (!p.lockDigits || p.lockDigits < 3 || p.lockDigits > 5) errors.push('Number lock requires 3–5 digits.');
      if (puzzle.solution && puzzle.solution.length !== p.lockDigits) {
        errors.push('Number lock solution digit count mismatch.');
      }
      break;
    }
    case 'spatial_rotate': {
      if (!p.spatialTiles || p.spatialTiles.length < 4) errors.push('Spatial rotate requires at least 4 tiles.');
      break;
    }
    case 'node_connect': {
      if (!p.graphNodes || p.graphNodes.length < 4) errors.push('Node connect requires at least 4 nodes.');
      if (!p.graphEdges || p.graphEdges.length < 4) errors.push('Node connect requires edges.');
      break;
    }
    case 'math_grid': {
      if (!p.mathCells || p.mathCells.length < 4) errors.push('Math grid requires at least 4 cells.');
      break;
    }
    case 'lateral_chamber': {
      if (!p.hotspots || p.hotspots.length < 2) errors.push('Lateral chamber requires inspectable hotspots.');
      break;
    }
    case 'boss_multistage': {
      if (!puzzle.bossStages || puzzle.bossStages.length < 3) {
        errors.push('Boss puzzle requires at least 3 stages.');
      } else {
        puzzle.bossStages.forEach((stage, i) => {
          const subRes = validatePuzzleSpec({
            ...stage.subPuzzle,
            id: `${puzzle.id ?? 'boss'}_s${i}`,
            worldId: puzzle.worldId ?? 1,
            roomNumber: puzzle.roomNumber ?? 1,
          });
          if (!subRes.valid) {
            errors.push(`Boss stage ${i + 1} invalid: ${subRes.errors.join(', ')}`);
          }
        });
      }
      break;
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
