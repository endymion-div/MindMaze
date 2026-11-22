import React from 'react';
import { PatternCell } from '../../game/types';

export const GeometryIcon: React.FC<{
  kind: 'triangle' | 'circle' | 'square' | 'diamond' | 'hexagon' | 'cross' | 'key' | 'eye' | 'clock' | 'rune';
  size?: number;
  rotation?: number;
  filled?: boolean;
  className?: string;
  clockTime?: string;
}> = ({ kind, size = 32, rotation = 0, filled = false, className = '', clockTime }) => {
  const stroke = 'currentColor';
  const fill = filled ? 'currentColor' : 'none';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      className={className}
      style={{ transform: `rotate(${rotation}deg)`, transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)' }}
      aria-hidden="true"
    >
      {kind === 'triangle' && (
        <polygon points="20,6 34,32 6,32" fill={fill} stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" />
      )}
      {kind === 'circle' && (
        <circle cx="20" cy="20" r="12" fill={fill} stroke={stroke} strokeWidth="2.4" />
      )}
      {kind === 'square' && (
        <rect x="8" y="8" width="24" height="24" rx="2" fill={fill} stroke={stroke} strokeWidth="2.4" />
      )}
      {kind === 'diamond' && (
        <polygon points="20,4 32,20 20,36 8,20" fill={fill} stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" />
      )}
      {kind === 'hexagon' && (
        <polygon
          points="20,5 33,12.5 33,27.5 20,35 7,27.5 7,12.5"
          fill={fill}
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      )}
      {kind === 'cross' && (
        <path d="M20 7V33M7 20H33" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
      )}
      {kind === 'key' && (
        <g fill="none" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="13" cy="20" r="6" />
          <path d="M19 20H34M29 20V26M33 20V24" />
        </g>
      )}
      {kind === 'eye' && (
        <g fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 20C8 12 14 9 20 9C26 9 32 12 36 20C32 28 26 31 20 31C14 31 8 28 4 20Z" />
          <circle cx="20" cy="20" r="4.5" fill="currentColor" />
        </g>
      )}
      {kind === 'clock' && (
        <g fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round">
          <circle cx="20" cy="20" r="14" />
          <path d="M20 11V20L26 23" />
          {clockTime && (
            <title>{clockTime}</title>
          )}
        </g>
      )}
      {kind === 'rune' && (
        <g fill="none" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 6V34M20 6L30 14L20 22M20 18L10 26L20 34" />
        </g>
      )}
    </svg>
  );
};

export const PatternCellGraphic: React.FC<{ cell: PatternCell; size?: number }> = ({ cell, size = 56 }) => {
  const items = Array.from({ length: cell.count });
  const iconSize = cell.count === 1 ? 30 : cell.count === 2 ? 20 : 16;

  return (
    <div
      className="flex flex-wrap items-center justify-center gap-1 text-indigo-200"
      style={{ width: size, height: size }}
    >
      {items.map((_, idx) => (
        <GeometryIcon
          key={idx}
          kind={cell.shape}
          size={iconSize}
          rotation={cell.rotation}
          filled={cell.filled}
        />
      ))}
    </div>
  );
};
