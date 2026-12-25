import { useState } from 'react';
import type { TileId } from '../contracts';
import { AVAILABLE_TILE_ASSETS, tileAssetUrl } from '../utils/assetRegistry';

interface TileIconProps {
  tid: TileId;
  size?: number;
  className?: string;
  faded?: boolean;
}

/**
 * Crisp scalable tile illustrations for all 23 ECOTONE tiles.
 * Renders compressed watercolor-and-ink WebP art when registered, falling back
 * automatically to inline SVG artwork if an asset is missing or fails to load.
 */
export function TileIcon({ tid, size = 28, className = '', faded = false }: TileIconProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const useWebp = AVAILABLE_TILE_ASSETS.has(tid) && !imgFailed;

  if (useWebp) {
    return (
      <img
        src={tileAssetUrl(tid)}
        alt=""
        width={size}
        height={size}
        aria-hidden="true"
        draggable={false}
        onError={() => setImgFailed(true)}
        className={`rounded-md object-cover ${className}`}
        style={{
          width: size,
          height: size,
          opacity: faded ? 0.65 : 1,
          pointerEvents: 'none',
          backgroundColor: '#F6F2E8',
        }}
      />
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="-24 -24 48 48"
      className={className}
      style={{ opacity: faded ? 0.55 : 1, pointerEvents: 'none', overflow: 'visible' }}
      aria-hidden="true"
    >
      <TileArt tid={tid} />
    </svg>
  );
}

/** Inner SVG artwork intended to be placed centered inside a 48x48 unit box. */
export function TileArt({ tid }: { tid: TileId }) {
  switch (tid) {
    case 'TER-01':
      return (
        <g fill="none" stroke="#0369a1" strokeWidth={3.4} strokeLinecap="round">
          <path d="M-16,-7 Q-8,-15 0,-7 T16,-7" />
          <path d="M-16,4 Q-8,-4 0,4 T16,4" stroke="#0284c7" />
          <path d="M-4,-1.5 L0,-4 L-3,-7" stroke="#e0f2fe" strokeWidth={1.8} />
        </g>
      );
    case 'TER-02':
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M-16,-9 Q-6,-15 0,-4 Q6,-15 16,-9" fill="none" stroke="#0369a1" strokeWidth={3.4} />
          <path d="M-16,4 Q-8,-1 0,4 T16,4" fill="none" stroke="#0d9488" strokeWidth={3.2} />
          <path d="M-11,12 Q0,8 11,12" fill="none" stroke="#0369a1" strokeWidth={2.5} />
        </g>
      );
    case 'TER-03':
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x={-3} y={7} width={6} height={10} rx={1} fill="#78350f" />
          <polygon points="0,-16 -13,8 13,8" fill="#14532d" />
          <polygon points="0,-11 -9,4 9,4" fill="#166534" />
        </g>
      );
    case 'HAZ-01':
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x={-14} y={-2} width={28} height={16} rx={1.5} fill="#334155" />
          <rect x={-10} y={-13} width={6} height={12} fill="#475569" />
          <rect x={3} y={-10} width={5.5} height={9} fill="#475569" />
          <circle cx={-5} cy={-17} r={3.6} fill="#64748b" />
          <circle cx={2} cy={-19} r={2.8} fill="#94a3b8" />
          <rect x={-9} y={3} width={4} height={4} fill="#fbbf24" />
          <rect x={-1} y={3} width={4} height={4} fill="#fbbf24" />
          <rect x={7} y={3} width={4} height={4} fill="#fbbf24" />
        </g>
      );
    case 'HAZ-02':
      return (
        <g fill="none" stroke="#9a3412" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
          <path d="M-15,-8 L-2,1 L14,-6" />
          <path d="M-2,1 L-6,14" />
          <path d="M3,-1 L10,12" />
          <path d="M-10,8 L-4,6" stroke="#b45309" strokeWidth={2} />
        </g>
      );
    case 'COM-H1':
      return (
        <g fill="none" strokeLinecap="round">
          <ellipse cx={0} cy={2} rx={15} ry={8.5} fill="#bae6fd" stroke="#0284c7" strokeWidth={2.8} />
          <ellipse cx={0} cy={2} rx={8} ry={4} stroke="#0369a1" strokeWidth={2.2} />
          <circle cx={0} cy={2} r={1.8} fill="#0369a1" />
        </g>
      );
    case 'COM-H2':
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M-15,9 L-6,-6 L6,-6 L15,9 Z" fill="#cbd5e1" stroke="#475569" strokeWidth={1.8} />
          <path d="M-9,9 L-3,0 L3,0 L9,9 Z" fill="#38bdf8" />
          <path d="M-7,-6 L-9,-14 M0,-6 L0,-15 M7,-6 L9,-14" stroke="#15803d" strokeWidth={2.4} />
        </g>
      );
    case 'COM-B1':
      return (
        <g strokeLinecap="round">
          <path d="M0,12 L0,-8 M0,12 L-11,-3 M0,12 L11,-3" fill="none" stroke="#15803d" strokeWidth={3} />
          <path d="M-6,12 L-8,2 M6,12 L8,2" fill="none" stroke="#22c55e" strokeWidth={2.2} />
          <circle cx={0} cy={-11} r={4.2} fill="#f59e0b" />
          <circle cx={-10} cy={-5} r={2.2} fill="#fbbf24" />
        </g>
      );
    case 'COM-B2':
      return (
        <g strokeLinecap="round">
          <path d="M-14,10 Q-8,-8 0,-4 Q8,-8 14,10 Z" fill="#16a34a" />
          <circle cx={-6} cy={-1} r={2.5} fill="#facc15" />
          <circle cx={6} cy={-1} r={2.5} fill="#fb7185" />
          <circle cx={0} cy={-7} r={2.4} fill="#f59e0b" />
          <circle cx={10} cy={-10} r={2.2} fill="#1e293b" />
        </g>
      );
    case 'COM-T1':
      return (
        <g strokeLinecap="round">
          <line x1={0} y1={13} x2={0} y2={-6} stroke="#334155" strokeWidth={3.2} />
          <line x1={-9} y1={13} x2={-9} y2={4} stroke="#64748b" strokeWidth={2.4} />
          <line x1={9} y1={13} x2={9} y2={4} stroke="#64748b" strokeWidth={2.4} />
          <circle cx={0} cy={-6} r={2.6} fill="#0284c7" />
          <path d="M-7,-10 A9,9 0 0,1 7,-10" fill="none" stroke="#0284c7" strokeWidth={2.4} />
          <path d="M-12,-14 A15,15 0 0,1 12,-14" fill="none" stroke="#38bdf8" strokeWidth={2} />
        </g>
      );
    case 'COM-T2':
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x={-14} y={-10} width={28} height={18} rx={2} fill="#1e3a8a" stroke="#93c5fd" strokeWidth={2} />
          <line x1={0} y1={-10} x2={0} y2={8} stroke="#93c5fd" strokeWidth={1.6} />
          <line x1={-14} y1={-1} x2={14} y2={-1} stroke="#93c5fd" strokeWidth={1.6} />
          <path d="M-9,14 L-6,10 M0,14 L0,10 M9,14 L6,10" stroke="#16a34a" strokeWidth={2.6} />
        </g>
      );
    case 'SCA-H1':
      return (
        <g strokeLinecap="round">
          <path d="M-15,10 Q-7,6 0,10 T15,10" fill="none" stroke="#0369a1" strokeWidth={3} />
          <line x1={-7} y1={10} x2={-7} y2={-12} stroke="#15803d" strokeWidth={2.6} />
          <line x1={0} y1={10} x2={0} y2={-10} stroke="#15803d" strokeWidth={2.6} />
          <line x1={7} y1={10} x2={7} y2={-12} stroke="#15803d" strokeWidth={2.6} />
          <rect x={-9.5} y={-13} width={5} height={9} rx={2.2} fill="#78350f" />
          <rect x={4.5} y={-11} width={5} height={8} rx={2.2} fill="#78350f" />
        </g>
      );
    case 'SCA-H2':
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <line x1={-15} y1={11} x2={15} y2={11} stroke="#0369a1" strokeWidth={3} />
          <path d="M0,2 L-10,11 M0,2 L-4,11 M0,2 L4,11 M0,2 L10,11" fill="none" stroke="#78350f" strokeWidth={2.4} />
          <circle cx={-5} cy={-5} r={7} fill="#0d9488" />
          <circle cx={5} cy={-5} r={7} fill="#15803d" />
          <circle cx={0} cy={-9} r={7} fill="#16a34a" />
        </g>
      );
    case 'SCA-B1':
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x={-3} y={7} width={6} height={10} rx={1} fill="#78350f" />
          <polygon points="0,-16 -14,3 14,3" fill="#15803d" />
          <polygon points="0,-8 -12,9 12,9" fill="#16a34a" />
          <circle cx={0} cy={-10} r={2.2} fill="#dcfce7" opacity={0.5} />
        </g>
      );
    case 'SCA-B2':
      return (
        <g strokeLinecap="round">
          <path d="M0,12 L0,-6 M0,4 L-11,-3 M0,4 L11,-3 M-6,9 L-13,8 M6,9 L13,8" fill="none" stroke="#15803d" strokeWidth={2.4} />
          <path d="M-8,-6 Q0,-17 8,-6 Z" fill="#d97706" />
          <circle cx={-11} cy={-4} r={2.5} fill="#fbbf24" />
          <circle cx={11} cy={-4} r={2.5} fill="#fbbf24" />
        </g>
      );
    case 'SCA-T1':
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <polygon points="-7,-12 0,-16 7,-12 7,-4 0,0 -7,-4" fill="#cbd5e1" stroke="#334155" strokeWidth={1.8} />
          <polygon points="-13,0 -6,-4 1,0 1,8 -6,12 -13,8" fill="#94a3b8" stroke="#334155" strokeWidth={1.8} />
          <polygon points="-1,0 6,-4 13,0 13,8 6,12 -1,8" fill="#cbd5e1" stroke="#334155" strokeWidth={1.8} />
          <path d="M0,6 L0,14 M-3,11 L0,14 L3,11" fill="none" stroke="#0284c7" strokeWidth={2.4} />
        </g>
      );
    case 'SCA-T2':
      return (
        <g strokeLinecap="round">
          <rect x={-15} y={4} width={30} height={6} fill="#64748b" />
          <path d="M-14,10 A14,14 0 0,1 14,10" fill="none" stroke="#334155" strokeWidth={4.2} />
          <path d="M-13,5 A13,13 0 0,1 13,5" fill="none" stroke="#16a34a" strokeWidth={3.8} />
          <circle cx={-5} cy={-9} r={2} fill="#15803d" />
          <circle cx={5} cy={-9} r={2} fill="#15803d" />
        </g>
      );
    case 'RES-H1':
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x={-13} y={2} width={26} height={10} rx={2} fill="#0369a1" />
          <rect x={-9} y={-7} width={18} height={9} rx={2} fill="#0284c7" />
          <circle cx={-7} cy={7} r={2.6} fill="#fef3c7" />
          <circle cx={0} cy={7} r={2.6} fill="#fde68a" />
          <circle cx={7} cy={7} r={2.6} fill="#fef3c7" />
          <path d="M-12,-12 Q0,-17 12,-12" fill="none" stroke="#38bdf8" strokeWidth={2.4} />
        </g>
      );
    case 'RES-H2':
      return (
        <g fill="none" strokeLinecap="round">
          <circle cx={0} cy={0} r={14} stroke="#0369a1" strokeWidth={2.8} fill="#e0f2fe" />
          <circle cx={0} cy={0} r={9} stroke="#0284c7" strokeWidth={2.4} />
          <circle cx={0} cy={0} r={4} stroke="#0369a1" strokeWidth={2.4} />
          <path d="M-4,-11 L0,-15 L4,-11" stroke="#0369a1" strokeWidth={2.4} />
        </g>
      );
    case 'RES-B1':
      return (
        <g strokeLinecap="round">
          <circle cx={0} cy={0} r={13} fill="#fef3c7" stroke="#d97706" strokeWidth={2.2} strokeDasharray="3 2" />
          <circle cx={0} cy={0} r={7} fill="none" stroke="#15803d" strokeWidth={2.2} />
          <path d="M0,-10 L0,10 M-10,0 L10,0 M-6,-6 L6,6 M6,-6 L-6,6" stroke="#b45309" strokeWidth={1.8} />
          <circle cx={0} cy={0} r={3} fill="#fff" stroke="#15803d" strokeWidth={2} />
        </g>
      );
    case 'RES-B2':
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M0,-15 C11,-11 14,1 0,14 C-14,1 -11,-11 0,-15 Z" fill="#15803d" stroke="#facc15" strokeWidth={2.6} />
          <path d="M0,-8 L0,8" stroke="#dcfce7" strokeWidth={2} />
          <circle cx={-4} cy={-2} r={2} fill="#facc15" />
          <circle cx={4} cy={-2} r={2} fill="#facc15" />
          <circle cx={0} cy={4} r={2.2} fill="#fef08a" />
        </g>
      );
    case 'RES-T1':
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <polygon points="0,-15 13,-7.5 13,7.5 0,15 -13,7.5 -13,-7.5" fill="#334155" stroke="#94a3b8" strokeWidth={2} />
          <polygon points="0,-7 6,0 0,7 -6,0" fill="#38bdf8" stroke="#e0f2fe" strokeWidth={1.4} />
        </g>
      );
    case 'RES-T2':
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M-15,9 A15,15 0 0,1 15,9" fill="none" stroke="#06b6d4" strokeWidth={4.2} />
          <path d="M-11,9 A11,11 0 0,1 11,9" fill="none" stroke="#16a34a" strokeWidth={3.4} />
          <polygon points="0,-15 2.5,-9 9,-9 3.8,-5.5 5.8,0.5 0,-3.2 -5.8,0.5 -3.8,-5.5 -9,-9 -2.5,-9" fill="#facc15" />
        </g>
      );
  }
}
