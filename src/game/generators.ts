import {
  Difficulty,
  ObservationObject,
  PatternCell,
  PuzzleSpec,
  SkillCategory,
} from './types';
import { validatePuzzleSpec } from './validator';

// Deterministic Mulberry32 PRNG
export function createRng(seedInput: number | string): () => number {
  let seed = typeof seedInput === 'number' ? seedInput : hashString(seedInput);
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const SYMBOL_BANK = [
  { symbol: '▲', label: 'Triangle' },
  { symbol: '●', label: 'Circle' },
  { symbol: '■', label: 'Square' },
  { symbol: '◆', label: 'Diamond' },
  { symbol: '★', label: 'Star' },
  { symbol: '✦', label: 'Prism' },
];

const CIPHER_WORDS: Record<Difficulty, string[]> = {
  easy: ['DOOR', 'LOCK', 'MIND', 'OPEN', 'ECHO', 'KEY', 'PATH'],
  medium: ['CIPHER', 'SHADOW', 'MIRROR', 'PRISM', 'VAULT', 'SILENT'],
  hard: ['LABYRINTH', 'ARCHITECT', 'SEQUENCE', 'THRESHOLD', 'ILLUSION'],
  master: ['PARADOX', 'SYNTHESIS', 'SINGULARITY', 'OBSERVATION'],
};

export function generateSymbolSequence(seed: number | string, difficulty: Difficulty): PuzzleSpec {
  const rng = createRng(seed);
  const count = difficulty === 'easy' ? 3 : difficulty === 'medium' ? 4 : 5;
  const chosen = [...SYMBOL_BANK].sort(() => rng() - 0.5).slice(0, count);

  const legend = chosen.map((c, idx) => ({
    symbol: c.symbol,
    label: c.label,
    value: idx + 1,
  }));

  // Palindromic or stepped cycle pattern
  const mode = rng() > 0.5 ? 'palindrome' : 'cycle_step';
  let fullSeq: string[] = [];
  let explanation = '';

  if (mode === 'palindrome') {
    const half = chosen.slice(0, 3).map((c) => c.symbol);
    fullSeq = [...half, ...half.slice(0, -1).reverse(), half[0]];
    if (difficulty === 'hard' || difficulty === 'master') {
      fullSeq = [...chosen.map((c) => c.symbol), ...chosen.slice(0, 2).reverse().map((c) => c.symbol)];
    }
    explanation = `The sequence mirrors back along its center axis (${fullSeq.join(' ')}).`;
  } else {
    const step = difficulty === 'easy' ? 1 : 2;
    const seqLen = difficulty === 'easy' ? 6 : 7;
    for (let i = 0; i < seqLen; i++) {
      fullSeq.push(chosen[(i * step) % chosen.length].symbol);
    }
    explanation = `Each step advances by ${step} position(s) through the ${chosen.length}-symbol ring.`;
  }

  const answer = fullSeq[fullSeq.length - 1];
  const displaySeq = [...fullSeq.slice(0, -1), '?'];

  return {
    id: `proc_sym_${hashString(String(seed))}`,
    worldId: 0,
    roomNumber: 0,
    title: 'Harmonic Glyph Seal',
    atmosphere: 'Carved glyphs pulse softly along the stone lintel, awaiting the final mark.',
    prompt: 'Analyze the legend and glyph sequence, then select the missing symbol.',
    category: 'pattern',
    difficulty,
    mechanic: 'symbol_sequence',
    payload: {
      legend,
      sequence: displaySeq,
      symbolOptions: chosen.map((c) => c.symbol),
    },
    solution: answer,
    hints: [
      'Convert each symbol into its numeric index from the legend.',
      mode === 'palindrome'
        ? 'Notice how the sequence rises and then folds backward symmetrically.'
        : 'Track how many steps forward each glyph shifts along the legend.',
      `The symbol right before the end points directly to ${answer} as the next link.`,
    ],
    explanation,
    targetTimeSeconds: difficulty === 'easy' ? 35 : 50,
    source: 'procedural',
  };
}

export function generateNumberSequence(seed: number | string, difficulty: Difficulty): PuzzleSpec {
  const rng = createRng(seed);
  const start = Math.floor(rng() * 6) + 2;
  let seq: number[] = [];
  let explanation = '';
  let hints: [string, string, string];

  if (difficulty === 'easy') {
    const diff = Math.floor(rng() * 5) + 3;
    seq = Array.from({ length: 6 }, (_, i) => start + i * diff);
    explanation = `Constant arithmetic progression adding ${diff} at each step.`;
    hints = [
      'Find the difference between adjacent numbers.',
      `Each term increases by the same constant value (+${diff}).`,
      `Add ${diff} to ${seq[seq.length - 2]}.`,
    ];
  } else if (difficulty === 'medium') {
    const mult = 2;
    const offset = Math.floor(rng() * 3) + 1;
    let cur = start;
    seq = [cur];
    for (let i = 1; i < 6; i++) {
      cur = cur * mult + offset;
      seq.push(cur);
    }
    explanation = `Each term follows the rule: (previous × ${mult}) + ${offset}.`;
    hints = [
      'Simple addition does not stay constant; try multiplication combined with an offset.',
      `Compare doubling each number with the actual next term.`,
      `Multiply ${seq[seq.length - 2]} by ${mult} and add ${offset}.`,
    ];
  } else if (difficulty === 'hard') {
    // Increasing second-order differences: +2, +4, +6, +8, +10
    const baseStep = Math.floor(rng() * 3) + 2;
    let cur = start;
    seq = [cur];
    for (let i = 1; i < 6; i++) {
      cur += i * baseStep;
      seq.push(cur);
    }
    explanation = `The gap between consecutive numbers grows by +${baseStep} each step.`;
    hints = [
      'Write down the differences between consecutive terms.',
      `The differences themselves increase by ${baseStep} each time.`,
      `Add ${5 * baseStep} to ${seq[seq.length - 2]}.`,
    ];
  } else {
    // Alternating double / +k or Fibonacci-like
    const a = Math.floor(rng() * 4) + 2;
    const b = Math.floor(rng() * 5) + 3;
    seq = [a, b];
    for (let i = 2; i < 6; i++) {
      seq.push(seq[i - 1] + seq[i - 2] + 1);
    }
    explanation = 'Each number equals the sum of the two previous numbers plus 1.';
    hints = [
      'Look at pairs of preceding numbers rather than a single prior term.',
      'Add the previous two numbers together and check how close you are.',
      `Compute ${seq[3]} + ${seq[4]} + 1.`,
    ];
  }

  const answer = seq[seq.length - 1];
  const displayNumbers: (number | string)[] = [...seq.slice(0, -1), '?'];

  return {
    id: `proc_num_${hashString(String(seed))}`,
    worldId: 0,
    roomNumber: 0,
    title: 'Vault Arithmetic Ledger',
    atmosphere: 'Illuminated numerals are etched into a rotating brass cylinder.',
    prompt: 'Deduce the governing numerical law and enter the missing final value.',
    category: 'math',
    difficulty,
    mechanic: 'number_sequence',
    payload: {
      numbers: displayNumbers,
    },
    solution: String(answer),
    hints,
    explanation,
    targetTimeSeconds: difficulty === 'easy' ? 40 : 65,
    source: 'procedural',
  };
}

export function generateCipherPuzzle(seed: number | string, difficulty: Difficulty): PuzzleSpec {
  const rng = createRng(seed);
  const words = CIPHER_WORDS[difficulty];
  const plaintext = words[Math.floor(rng() * words.length)];
  const shift =
    difficulty === 'easy'
      ? Math.floor(rng() * 4) + 2
      : difficulty === 'medium'
        ? Math.floor(rng() * 7) + 4
        : Math.floor(rng() * 14) + 7;

  const encode = (text: string, s: number) =>
    text
      .split('')
      .map((ch) => {
        const code = ch.charCodeAt(0) - 65;
        if (code < 0 || code > 25) return ch;
        return String.fromCharCode(((code + s) % 26) + 65);
      })
      .join('');

  const ciphertext = encode(plaintext, shift);
  const samplePlain = plaintext[0];
  const sampleCipher = ciphertext[0];

  return {
    id: `proc_ciph_${hashString(String(seed))}`,
    worldId: 0,
    roomNumber: 0,
    title: 'Rotating Cipher Lock',
    atmosphere: 'Concentric bronze rings click into place as you test letter alignments.',
    prompt: 'Decode the encrypted word using the interactive cipher dial.',
    category: 'crypto',
    difficulty,
    mechanic: 'cipher_wheel',
    payload: {
      cipherMode: 'caesar',
      ciphertext,
      knownSample:
        difficulty === 'master'
          ? `First and last letters shift identically (+${shift})`
          : `Clue: ${samplePlain} encodes to ${sampleCipher}`,
      suggestedShift: 0,
    },
    solution: plaintext,
    hints: [
      'Each letter in the ciphertext has been shifted forward in the alphabet by a fixed key.',
      `Test shifting backward by ${shift} positions on the interactive dial.`,
      `The decoded word begins with "${plaintext[0]}" and ends with "${plaintext[plaintext.length - 1]}".`,
    ],
    explanation: `Applying a Caesar shift of -${shift} decodes ${ciphertext} into ${plaintext}.`,
    targetTimeSeconds: difficulty === 'easy' ? 45 : 75,
    source: 'procedural',
  };
}

export function generateSwitchLogic(seed: number | string, difficulty: Difficulty): PuzzleSpec {
  const rng = createRng(seed);
  const count = difficulty === 'easy' ? 3 : difficulty === 'medium' ? 4 : 5;
  const targetMask = Array.from({ length: count }, () => rng() > 0.45);
  if (targetMask.every((v) => !v)) targetMask[0] = true;

  const switches = Array.from({ length: count }, (_, i) => ({
    id: `SW-${i + 1}`,
    label: `Relay ${String.fromCharCode(65 + i)}`,
    initial: false,
  }));

  const targetIndicators = targetMask.map(
    (on, i) => `Node ${String.fromCharCode(65 + i)} must be ${on ? 'ACTIVE' : 'DORMANT'}`,
  );

  // Build solvable linked XOR pairs by applying 2-3 valid button presses from target state backwards
  const linkedPairs: [number, number][] = [];
  if (difficulty !== 'easy') {
    for (let i = 0; i < count - 1; i++) {
      linkedPairs.push([i, i + 1]);
    }
  }

  const solutionCode = targetMask.map((b) => (b ? '1' : '0')).join('');

  return {
    id: `proc_sw_${hashString(String(seed))}`,
    worldId: 0,
    roomNumber: 0,
    title: 'Coupled Relay Conduit',
    atmosphere: 'Brass breaker switches hum behind glass. Flipping one may echo through its neighbor.',
    prompt: 'Set the relay board so every indicator matches the target schematic.',
    category: 'logic',
    difficulty,
    mechanic: 'switch_board',
    payload: {
      switches,
      targetIndicators,
      circuitRule: difficulty === 'easy' ? 'exact_mask' : 'linked_xor',
      linkedPairs,
      targetMask,
    },
    solution: solutionCode,
    hints: [
      'Each switch directly controls its indicator—and in harder rooms, also flips an adjacent relay.',
      'Work from left to right: lock Node A first, then adjust downstream relays.',
      `Target state binary pattern: ${targetMask.map((m) => (m ? 'ON' : 'OFF')).join(' · ')}.`,
    ],
    explanation: `Aligning the relays to ${targetMask.map((m) => (m ? 'ON' : 'OFF')).join(', ')} completes the circuit.`,
    targetTimeSeconds: 55,
    source: 'procedural',
  };
}

export function generateMemorySequence(seed: number | string, difficulty: Difficulty): PuzzleSpec {
  const rng = createRng(seed);
  const len = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 5 : difficulty === 'hard' ? 6 : 7;
  const items = Array.from({ length: len }, (_, idx) => {
    const pickIdx = Math.floor(rng() * SYMBOL_BANK.length);
    const chosen = SYMBOL_BANK[pickIdx];
    return {
      id: `m_${idx}_${chosen.label}`,
      symbol: chosen.symbol,
      label: chosen.label,
      toneIndex: pickIdx,
    };
  });

  const solution = items.map((it) => it.symbol).join(' ');

  return {
    id: `proc_mem_${hashString(String(seed))}`,
    worldId: 0,
    roomNumber: 0,
    title: 'Resonance Echo',
    atmosphere: 'Five acoustic runes shimmer in sequence before fading into obsidian silence.',
    prompt: 'Observe and listen to the sequence carefully, then reproduce it in exact order.',
    category: 'memory',
    difficulty,
    mechanic: 'memory_sequence',
    payload: {
      memoryItems: items,
      symbolOptions: SYMBOL_BANK.map((s) => s.symbol),
      revealDurationMs: difficulty === 'easy' ? 3200 : difficulty === 'medium' ? 2800 : 2500,
    },
    solution,
    hints: [
      'Chunk the sequence into pairs or triplets rather than memorizing single isolated glyphs.',
      `The sequence starts with ${items[0].symbol} and ends with ${items[items.length - 1].symbol}.`,
      `First three glyphs: ${items.slice(0, 3).map((i) => i.symbol).join(' ')}.`,
    ],
    explanation: `The exact resonance order was ${solution}.`,
    targetTimeSeconds: 45,
    source: 'procedural',
  };
}

export function generateMemoryGrid(seed: number | string, difficulty: Difficulty): PuzzleSpec {
  const rng = createRng(seed);
  const gridSize = difficulty === 'easy' ? 3 : 4;
  const total = gridSize * gridSize;
  const activeCount = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 5 : difficulty === 'hard' ? 6 : 7;

  const indices = Array.from({ length: total }, (_, i) => i)
    .sort(() => rng() - 0.5)
    .slice(0, activeCount)
    .sort((a, b) => a - b);

  return {
    id: `proc_mgrid_${hashString(String(seed))}`,
    worldId: 0,
    roomNumber: 0,
    title: 'Constellation Floor',
    atmosphere: 'Floor plates briefly ignite beneath your feet before plunging back into darkness.',
    prompt: 'Memorize the illuminated floor tiles, then step on the exact pattern.',
    category: 'memory',
    difficulty,
    mechanic: 'memory_grid',
    payload: {
      gridSize,
      activeCells: indices,
      revealDurationMs: difficulty === 'easy' ? 2600 : 2100,
    },
    solution: indices.join(','),
    hints: [
      'Trace an imaginary geometric line connecting the lit tiles in your mind.',
      `There are exactly ${activeCount} illuminated tiles across the ${gridSize}×${gridSize} floor.`,
      `Row 1 contains ${indices.filter((i) => i < gridSize).length} active tile(s); first active index is #${indices[0] + 1}.`,
    ],
    explanation: `The constellation occupied tiles ${indices.map((i) => `#${i + 1}`).join(', ')}.`,
    targetTimeSeconds: 40,
    source: 'procedural',
  };
}

export function generatePatternMatrix(seed: number | string, difficulty: Difficulty): PuzzleSpec {
  const rng = createRng(seed);
  const shapes: PatternCell['shape'][] = ['triangle', 'circle', 'square', 'diamond', 'hexagon'];
  const rowShapes = [shapes[0], shapes[1], shapes[2]].sort(() => rng() - 0.5);

  const cells: (PatternCell | null)[] = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (r === 2 && c === 2) {
        cells.push(null);
      } else {
        cells.push({
          shape: rowShapes[r],
          rotation: ((r + c) * 90) % 360,
          count: (c % 3) + 1,
          filled: difficulty === 'easy' ? r % 2 === 0 : (r + c) % 2 === 0,
        });
      }
    }
  }

  const targetCell: PatternCell = {
    shape: rowShapes[2],
    rotation: ((2 + 2) * 90) % 360,
    count: 3,
    filled: difficulty === 'easy' ? 2 % 2 === 0 : (2 + 2) % 2 === 0,
  };

  const distractors: PatternCell[] = [
    { ...targetCell, count: 2 },
    { ...targetCell, rotation: (targetCell.rotation + 90) % 360 },
    { ...targetCell, shape: rowShapes[0] },
  ];

  const options = [targetCell, ...distractors].sort(() => rng() - 0.5);
  const correctIdx = options.findIndex(
    (o) =>
      o.shape === targetCell.shape &&
      o.rotation === targetCell.rotation &&
      o.count === targetCell.count &&
      o.filled === targetCell.filled,
  );

  return {
    id: `proc_mat_${hashString(String(seed))}`,
    worldId: 0,
    roomNumber: 0,
    title: 'Geometric Tablet Matrix',
    atmosphere: 'Eight etched stone tablets form an incomplete 3×3 law.',
    prompt: 'Inspect how shape, count, rotation, and fill evolve across rows and columns to complete the bottom-right tile.',
    category: 'pattern',
    difficulty,
    mechanic: 'pattern_matrix',
    payload: {
      matrixCells: cells,
      matrixOptions: options,
      correctMatrixIndex: correctIdx,
    },
    solution: String(correctIdx),
    hints: [
      'Observe each row independently: notice which attribute stays fixed across a row.',
      'Count increases from 1 to 2 to 3 as you move from left column to right column.',
      `The missing tile uses ${targetCell.shape} (count ${targetCell.count}) with ${targetCell.filled ? 'solid' : 'hollow'} fill.`,
    ],
    explanation: `Each row locks a shape while column position sets count (1, 2, 3) and diagonal step rotates by 90°.`,
    targetTimeSeconds: 55,
    source: 'procedural',
  };
}

export function generateObservationCount(seed: number | string, difficulty: Difficulty): PuzzleSpec {
  const rng = createRng(seed);
  const kinds: ObservationObject['kind'][] = ['triangle', 'circle', 'square', 'diamond', 'rune'];
  const targetKind = kinds[Math.floor(rng() * 3)];
  const totalCount = difficulty === 'easy' ? 9 : difficulty === 'medium' ? 12 : 15;
  let targetMatches = 0;

  const objects: ObservationObject[] = [];
  for (let i = 0; i < totalCount; i++) {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const pick = rng() < 0.38 ? targetKind : kinds[(kinds.indexOf(targetKind) + 1 + Math.floor(rng() * 3)) % kinds.length];
    if (pick === targetKind) targetMatches++;
    objects.push({
      id: `obs_${i}`,
      kind: pick,
      x: 14 + col * 18 + Math.floor(rng() * 6 - 3),
      y: 22 + row * 28 + Math.floor(rng() * 6 - 3),
      rotation: Math.floor(rng() * 4) * 45,
      scale: 0.85 + rng() * 0.35,
      label: pick,
    });
  }

  if (targetMatches === 0) {
    objects[0].kind = targetKind;
    objects[0].label = targetKind;
    targetMatches = 1;
  }

  return {
    id: `proc_obs_${hashString(String(seed))}`,
    worldId: 0,
    roomNumber: 0,
    title: 'Chamber Inventory',
    atmosphere: 'Floating geometric relics hang suspended inside an observational lens.',
    prompt: `Scan the chamber carefully. Exactly how many ${targetKind.toUpperCase()} relics are suspended in the room?`,
    category: 'observation',
    difficulty,
    mechanic: 'observation_scene',
    payload: {
      sceneVariant: 'count',
      sceneObjects: objects,
      observationInputType: 'number',
    },
    solution: String(targetMatches),
    hints: [
      `Scan the chamber row by row from top-left to bottom-right, ignoring rotations.`,
      `Focus exclusively on ${targetKind} geometry—rotations still count as the same shape.`,
      `The count is between ${Math.max(1, targetMatches - 1)} and ${targetMatches + 1}.`,
    ],
    explanation: `Scanning across all sectors reveals exactly ${targetMatches} ${targetKind} relics.`,
    targetTimeSeconds: 35,
    source: 'procedural',
  };
}

export function generateSpatialRotate(seed: number | string, difficulty: Difficulty): PuzzleSpec {
  const rng = createRng(seed);
  const size = difficulty === 'easy' ? 2 : 3;
  // Simple straight conduit alignment puzzle: all arrows/lines must point right (0 deg) or straight flow
  const tiles = Array.from({ length: size * size }, (_, i) => {
    const startRot = [90, 180, 270][Math.floor(rng() * 3)];
    return {
      id: `st_${i}`,
      kind: 'arrow' as const,
      targetRotation: 0,
      initialRotation: startRot,
    };
  });

  return {
    id: `proc_spa_${hashString(String(seed))}`,
    worldId: 0,
    roomNumber: 0,
    title: 'Vector Conduit Alignment',
    atmosphere: 'Rotating stone directional seals block the eastern exit.',
    prompt: 'Rotate every directional prism until all vectors align eastward (pointing →) toward the exit.',
    category: 'spatial',
    difficulty,
    mechanic: 'spatial_rotate',
    payload: {
      spatialGridSize: size,
      spatialTiles: tiles,
    },
    solution: tiles.map(() => '0').join(','),
    hints: [
      'Click or tap any tile to rotate its vector 90° clockwise.',
      'Align every directional arrow so all conduits point straight right (→).',
      'Check each row from top to bottom to ensure zero misaligned tiles remain.',
    ],
    explanation: 'Aligning every conduit tile to 0° (eastward) channels power to the exit lock.',
    targetTimeSeconds: 40,
    source: 'procedural',
  };
}

export function generateEndlessPuzzle(index: number, difficulty: Difficulty, preferredCategory?: SkillCategory): PuzzleSpec {
  const generators: Array<{ cat: SkillCategory; fn: (s: string, d: Difficulty) => PuzzleSpec }> = [
    { cat: 'pattern', fn: generateSymbolSequence },
    { cat: 'math', fn: generateNumberSequence },
    { cat: 'crypto', fn: generateCipherPuzzle },
    { cat: 'logic', fn: generateSwitchLogic },
    { cat: 'memory', fn: generateMemorySequence },
    { cat: 'memory', fn: generateMemoryGrid },
    { cat: 'pattern', fn: generatePatternMatrix },
    { cat: 'observation', fn: generateObservationCount },
    { cat: 'spatial', fn: generateSpatialRotate },
  ];

  const pool = preferredCategory
    ? generators.filter((g) => g.cat === preferredCategory)
    : generators;
  const activePool = pool.length > 0 ? pool : generators;
  const chosen = activePool[index % activePool.length];
  const spec = chosen.fn(`endless_${index}_${chosen.cat}_${difficulty}`, difficulty);

  const check = validatePuzzleSpec(spec);
  if (!check.valid) {
    return generateNumberSequence(`fallback_${index}`, difficulty);
  }
  return {
    ...spec,
    roomNumber: index + 1,
    source: 'procedural',
  };
}

export function generateDailyPuzzle(dateStr: string): PuzzleSpec {
  // Monday=Logic, Tuesday=Pattern, Wednesday=Memory, Thursday=Crypto, Friday=Observation, Saturday=Spatial, Sunday=Math
  const dateObj = new Date(`${dateStr}T12:00:00Z`);
  const day = dateObj.getUTCDay(); // 0 Sun .. 6 Sat

  let spec: PuzzleSpec;
  switch (day) {
    case 1:
      spec = generateSwitchLogic(`daily_${dateStr}`, 'medium');
      break;
    case 2:
      spec = generatePatternMatrix(`daily_${dateStr}`, 'medium');
      break;
    case 3:
      spec = generateMemorySequence(`daily_${dateStr}`, 'medium');
      break;
    case 4:
      spec = generateCipherPuzzle(`daily_${dateStr}`, 'hard');
      break;
    case 5:
      spec = generateObservationCount(`daily_${dateStr}`, 'medium');
      break;
    case 6:
      spec = generateSpatialRotate(`daily_${dateStr}`, 'medium');
      break;
    default:
      spec = generateNumberSequence(`daily_${dateStr}`, 'hard');
      break;
  }

  return {
    ...spec,
    id: `daily_${dateStr}`,
    title: `Daily Transmission · ${dateStr}`,
    source: 'daily',
  };
}
