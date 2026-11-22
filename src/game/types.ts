export type SkillCategory =
  | 'logic'
  | 'pattern'
  | 'memory'
  | 'observation'
  | 'spatial'
  | 'math'
  | 'lateral'
  | 'crypto';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'master';

export type PuzzleMechanic =
  | 'symbol_sequence'
  | 'logic_doors'
  | 'switch_board'
  | 'deduction_order'
  | 'pattern_matrix'
  | 'number_sequence'
  | 'memory_sequence'
  | 'memory_grid'
  | 'observation_scene'
  | 'cipher_wheel'
  | 'number_lock'
  | 'spatial_rotate'
  | 'node_connect'
  | 'math_grid'
  | 'lateral_chamber'
  | 'boss_multistage';

export type GameShellState = 'title' | 'playing' | 'paused' | 'gameover';

export type AppView =
  | 'chamber'
  | 'map'
  | 'daily'
  | 'endless'
  | 'practice'
  | 'challenge'
  | 'achievements'
  | 'leaderboard'
  | 'stats'
  | 'profile'
  | 'settings';

export interface SymbolMapping {
  symbol: string;
  label: string;
  value: string | number;
}

export interface LogicDoorOption {
  id: string;
  label: string;
  statement: string;
  engraving?: string;
}

export interface SwitchRule {
  id: string;
  label: string;
  initial: boolean;
}

export interface PatternCell {
  shape: 'triangle' | 'circle' | 'square' | 'diamond' | 'hexagon' | 'cross';
  rotation: number; // degrees: 0, 90, 180, 270
  count: number; // 1..4
  filled: boolean;
}

export interface ObservationObject {
  id: string;
  kind: 'triangle' | 'circle' | 'square' | 'diamond' | 'key' | 'eye' | 'clock' | 'rune';
  x: number; // 0..100
  y: number; // 0..100
  rotation: number;
  scale: number;
  label: string;
  changedInAfter?: boolean;
  clockTime?: string;
}

export interface SpatialTile {
  id: string;
  kind: 'straight' | 'corner' | 'tee' | 'arrow';
  targetRotation: number; // 0, 90, 180, 270
  initialRotation: number;
  symmetric180?: boolean;
}

export interface GraphNode {
  id: string;
  label: string;
  x: number; // 0..100
  y: number; // 0..100
  role?: 'start' | 'end' | 'relay' | 'trap';
}

export interface GraphEdge {
  from: string;
  to: string;
  weight?: number;
}

export interface MathGridCell {
  row: number;
  col: number;
  value: number | null; // null means editable
}

export interface LateralHotspot {
  id: string;
  label: string;
  x: number;
  y: number;
  clue: string;
}

export interface BossStageSpec {
  stageNumber: number;
  title: string;
  prompt: string;
  subPuzzle: Omit<PuzzleSpec, 'id' | 'worldId' | 'roomNumber' | 'isBoss' | 'bossStages'>;
}

export interface PuzzleMechanicPayload {
  // symbol_sequence
  legend?: SymbolMapping[];
  sequence?: string[]; // last item '?' if missing
  symbolOptions?: string[];

  // logic_doors
  doors?: LogicDoorOption[];
  truthRule?: string;

  // switch_board
  switches?: SwitchRule[];
  targetIndicators?: string[];
  circuitRule?: 'all_on' | 'parity_even' | 'exact_mask' | 'linked_xor';
  linkedPairs?: [number, number][]; // toggling i also toggles linked partners
  targetMask?: boolean[];

  // deduction_order
  items?: { id: string; label: string; symbol?: string }[];
  clues?: string[];
  correctOrder?: string[];

  // pattern_matrix
  matrixCells?: (PatternCell | null)[]; // 3x3 flattened, null is missing
  matrixOptions?: PatternCell[];
  correctMatrixIndex?: number;

  // number_sequence
  numbers?: (number | string)[];
  unitHint?: string;

  // memory_sequence
  memoryItems?: { id: string; symbol: string; label: string; toneIndex: number }[];
  revealDurationMs?: number;

  // memory_grid
  gridSize?: number; // 3, 4, 5
  activeCells?: number[]; // indices in 0..gridSize*gridSize-1

  // observation_scene
  sceneVariant?: 'count' | 'difference' | 'clock_freeze' | 'changed_object';
  sceneObjects?: ObservationObject[];
  sceneAfterObjects?: ObservationObject[];
  observationOptions?: { id: string; label: string }[];
  observationInputType?: 'number' | 'choice';

  // cipher_wheel
  cipherMode?: 'caesar' | 'symbol_sub' | 'number_letter';
  ciphertext?: string;
  knownSample?: string; // e.g. "A -> D" or "1 -> A"
  suggestedShift?: number;
  substitutionMap?: Record<string, string>;

  // number_lock
  lockDigits?: number; // 3, 4, 5
  lockClues?: string[];

  // spatial_rotate
  spatialGridSize?: number;
  spatialTiles?: SpatialTile[];

  // node_connect
  graphNodes?: GraphNode[];
  graphEdges?: GraphEdge[];
  requiredLength?: number;
  mustVisit?: string[];

  // math_grid
  mathGridSize?: number;
  mathCells?: MathGridCell[];
  targetRowSum?: number;
  rowTargets?: number[];
  colTargets?: number[];

  // lateral_chamber
  hotspots?: LateralHotspot[];
  lateralOptions?: { id: string; label: string }[];
  lateralInputMode?: 'choice' | 'text';

  // boss_multistage
  bossName?: string;
  bossSubtitle?: string;
}

export interface PuzzleSpec {
  id: string;
  worldId: number;
  roomNumber: number;
  title: string;
  atmosphere: string;
  prompt: string;
  category: SkillCategory;
  difficulty: Difficulty;
  mechanic: PuzzleMechanic;
  payload: PuzzleMechanicPayload;
  solution: string; // canonical normalized string representation
  acceptableAnswers?: string[]; // optional alternative valid representations
  hints: [string, string, string];
  explanation: string;
  timeLimitSeconds?: number; // optional timed challenge
  targetTimeSeconds: number;
  isBoss?: boolean;
  isSecret?: boolean;
  bossStages?: BossStageSpec[];
  storyUnlockText?: string;
  source?: 'story' | 'procedural' | 'ai' | 'daily';
}

export interface WorldDef {
  id: number;
  name: string;
  subtitle: string;
  focus: string;
  primaryCategories: SkillCategory[];
  requiredRoomsToUnlockNext: number;
  openingFragment: string;
  completionFragment: string;
  accentColor: string;
}

export interface SkillRatings {
  logic: number;
  pattern: number;
  memory: number;
  observation: number;
  spatial: number;
  math: number;
  lateral: number;
  crypto: number;
}

export interface SolveRecord {
  puzzleId: string;
  title: string;
  category: SkillCategory;
  difficulty: Difficulty;
  solved: boolean;
  score: number;
  xpEarned: number;
  timeSeconds: number;
  hintsUsed: number;
  attempts: number;
  timestamp: string;
  mode: 'story' | 'daily' | 'endless' | 'practice' | 'challenge';
}

export interface PlayerProfile {
  name: string;
  username: string;
  avatarId: string;
  createdAt: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  category: 'progression' | 'mastery' | 'speed' | 'secret';
  xpReward: number;
}

export interface LeaderboardEntry {
  rank?: number;
  username: string;
  avatarId: string;
  xp: number;
  bestScore: number;
  puzzlesSolved: number;
  dailyScore?: number;
  weeklyXp?: number;
  isPlayer?: boolean;
}

export interface ScoreBreakdown {
  base: number;
  fastBonus: number;
  noHintBonus: number;
  perfectBonus: number;
  hintPenalty: number;
  attemptPenalty: number;
  multiplier: number;
  total: number;
}

export interface GameSettings {
  soundEnabled: boolean;
  ambienceEnabled: boolean;
  reducedMotion: boolean;
  highContrast: boolean;
}

export interface SavedGameState {
  profile: PlayerProfile;
  xp: number;
  bestScore: number;
  totalScore: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null; // YYYY-MM-DD
  streakDates: string[]; // YYYY-MM-DD list
  solvedRoomIds: string[];
  discoveredSecretIds: string[];
  unlockedAchievements: string[];
  skills: SkillRatings;
  adaptiveOffset: Record<SkillCategory, number>; // -1..+2 difficulty shift
  history: SolveRecord[];
  dailyCompletedDates: Record<string, number>; // date -> score
  endlessBestStreak: number;
  totalHintsUsed: number;
  totalAttempts: number;
  coreEnding?: 'transcendent' | 'architect_heir' | 'escaped';
  settings: GameSettings;
}
