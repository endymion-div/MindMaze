import React from 'react';
import { PuzzleSpec } from '../../game/types';
import {
  DeductionOrderBoard,
  LogicDoorsBoard,
  NumberLockBoard,
  NumberSequenceBoard,
  SwitchBoardMechanic,
  SymbolSequenceBoard,
} from './SequenceAndLogicBoards';
import {
  CipherWheelBoard,
  LateralChamberBoard,
  MathGridBoard,
  MemoryGridBoard,
  MemorySequenceBoard,
  NodeConnectBoard,
  ObservationSceneBoard,
  PatternMatrixBoard,
  SpatialRotateBoard,
} from './VisualAndMemoryBoards';

interface PuzzleBoardRouterProps {
  puzzle: PuzzleSpec;
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
}

export const PuzzleBoardRouter: React.FC<PuzzleBoardRouterProps> = ({
  puzzle,
  value,
  onChange,
  disabled,
}) => {
  switch (puzzle.mechanic) {
    case 'symbol_sequence':
      return <SymbolSequenceBoard puzzle={puzzle} value={value} onChange={onChange} disabled={disabled} />;
    case 'logic_doors':
      return <LogicDoorsBoard puzzle={puzzle} value={value} onChange={onChange} disabled={disabled} />;
    case 'switch_board':
      return <SwitchBoardMechanic puzzle={puzzle} value={value} onChange={onChange} disabled={disabled} />;
    case 'deduction_order':
      return <DeductionOrderBoard puzzle={puzzle} value={value} onChange={onChange} disabled={disabled} />;
    case 'pattern_matrix':
      return <PatternMatrixBoard puzzle={puzzle} value={value} onChange={onChange} disabled={disabled} />;
    case 'number_sequence':
      return <NumberSequenceBoard puzzle={puzzle} value={value} onChange={onChange} disabled={disabled} />;
    case 'memory_sequence':
      return <MemorySequenceBoard puzzle={puzzle} value={value} onChange={onChange} disabled={disabled} />;
    case 'memory_grid':
      return <MemoryGridBoard puzzle={puzzle} value={value} onChange={onChange} disabled={disabled} />;
    case 'observation_scene':
      return <ObservationSceneBoard puzzle={puzzle} value={value} onChange={onChange} disabled={disabled} />;
    case 'cipher_wheel':
      return <CipherWheelBoard puzzle={puzzle} value={value} onChange={onChange} disabled={disabled} />;
    case 'number_lock':
      return <NumberLockBoard puzzle={puzzle} value={value} onChange={onChange} disabled={disabled} />;
    case 'spatial_rotate':
      return <SpatialRotateBoard puzzle={puzzle} value={value} onChange={onChange} disabled={disabled} />;
    case 'node_connect':
      return <NodeConnectBoard puzzle={puzzle} value={value} onChange={onChange} disabled={disabled} />;
    case 'math_grid':
      return <MathGridBoard puzzle={puzzle} value={value} onChange={onChange} disabled={disabled} />;
    case 'lateral_chamber':
      return <LateralChamberBoard puzzle={puzzle} value={value} onChange={onChange} disabled={disabled} />;
    default:
      return (
        <div className="rounded-lg border border-slate-800 bg-[#101626] p-4 text-sm text-slate-300">
          Unsupported mechanism.
        </div>
      );
  }
};
