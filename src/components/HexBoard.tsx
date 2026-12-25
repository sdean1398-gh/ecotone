import { useEffect, useMemo, useRef, useState } from 'react';
import {
  TILES,
  type GameState,
  type HexKey,
  type MaturationPopup,
  type Pillar,
  type ViewportState,
} from '../contracts';
import { axialToPixel, flatTopHexPoints, keyOf } from '../engine/hex';
import { legalHexesFor } from '../engine/locks';
import { lLabel, tShort } from '../utils/labels';
import { TileArt } from './TileIcon';

interface HexBoardProps {
  state: GameState;
  popups: MaturationPopup[];
  onHexClick: (k: HexKey) => void;
  onViewportChange?: (vp: ViewportState) => void;
  enableZoomPan?: boolean;
}

const PILLAR_FILL: Record<Pillar, string> = {
  H: '#bae6fd',
  B: '#bbf7d0',
  T: '#e2e8f0',
  HAZ: '#fed7aa',
};

const PILLAR_STROKE: Record<Pillar, string> = {
  H: '#0369a1',
  B: '#14532d',
  T: '#334155',
  HAZ: '#b45309',
};

export function HexBoard({
  state,
  popups,
  onHexClick,
  onViewportChange,
  enableZoomPan = false,
}: HexBoardProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState({ width: 390, height: 340 });
  const [viewport, setViewport] = useState<ViewportState>({ zoom: 1, panX: 0, panY: 0 });
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
    moved: boolean;
    pinchStartDist: number | null;
    pinchStartZoom: number;
  } | null>(null);
  const suppressClickRef = useRef(false);

  // Measure container responsively
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setDims({ width: r.width, height: r.height });
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  // Reset zoom/pan when mode or tier changes
  useEffect(() => {
    const next = { zoom: 1, panX: 0, panY: 0 };
    setViewport(next);
    onViewportChange?.(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.mode, state.tier]);

  const updateViewport = (next: ViewportState) => {
    const clampedZoom = Math.max(0.85, Math.min(2.4, Number(next.zoom.toFixed(2))));
    const maxPan = 180 * clampedZoom;
    const clamped: ViewportState = {
      zoom: clampedZoom,
      panX: Math.max(-maxPan, Math.min(maxPan, Math.round(next.panX))),
      panY: Math.max(-maxPan, Math.min(maxPan, Math.round(next.panY))),
    };
    setViewport(clamped);
    onViewportChange?.(clamped);
  };

  const board = state.scout ? state.boardB : state.boardA;
  const cols = board.radius === 2 ? 5.6 : board.radius === 3 ? 7.6 : 9.6;
  const rows = board.radius === 2 ? 5.4 : board.radius === 3 ? 7.4 : 9.4;
  const hexSize = Math.max(
    18,
    Math.min((dims.width - 24) / (cols * 1.5), (dims.height - 46) / (rows * Math.sqrt(3))),
  );
  const cx = dims.width / 2;
  const cy = dims.height / 2 + 12;

  const legalSet = useMemo(() => {
    if (state.scout || !state.selected) return new Set<HexKey>();
    return new Set(legalHexesFor(board, state.selected.tid));
  }, [board, state.scout, state.selected]);

  const centers = useMemo(() => {
    const map: Record<HexKey, { x: number; y: number }> = {};
    for (const [q, r] of board.hexes) {
      const [x, y] = axialToPixel(q, r, hexSize, cx, cy);
      map[keyOf(q, r)] = { x, y };
    }
    return map;
  }, [board.hexes, cx, cy, hexSize]);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!enableZoomPan) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 1) {
      dragStateRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        startPanX: viewport.panX,
        startPanY: viewport.panY,
        moved: false,
        pinchStartDist: null,
        pinchStartZoom: viewport.zoom,
      };
    } else if (pointersRef.current.size === 2) {
      const pts = [...pointersRef.current.values()];
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      dragStateRef.current = {
        startX: (pts[0].x + pts[1].x) / 2,
        startY: (pts[0].y + pts[1].y) / 2,
        startPanX: viewport.panX,
        startPanY: viewport.panY,
        moved: true,
        pinchStartDist: d,
        pinchStartZoom: viewport.zoom,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!enableZoomPan || !dragStateRef.current) return;
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const ds = dragStateRef.current;
    if (pointersRef.current.size === 2 && ds.pinchStartDist) {
      const pts = [...pointersRef.current.values()];
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      updateViewport({
        zoom: ds.pinchStartZoom * (d / ds.pinchStartDist),
        panX: ds.startPanX,
        panY: ds.startPanY,
      });
      return;
    }

    const dx = e.clientX - ds.startX;
    const dy = e.clientY - ds.startY;
    if (!ds.moved && Math.hypot(dx, dy) > 6) {
      ds.moved = true;
    }
    if (ds.moved) {
      updateViewport({
        zoom: viewport.zoom,
        panX: ds.startPanX + dx,
        panY: ds.startPanY + dy,
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (dragStateRef.current?.moved) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);
    }
    if (pointersRef.current.size === 0) {
      dragStateRef.current = null;
    }
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    if (!enableZoomPan) return;
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    updateViewport({ ...viewport, zoom: viewport.zoom * factor });
  };

  const handleHexTap = (k: HexKey) => {
    if (suppressClickRef.current) return;
    onHexClick(k);
  };

  const bannerText = state.scout
    ? 'VIEWING RIVAL BOARD — Tap Scout to return'
    : state.focusedLockKey && board.locks[state.focusedLockKey]
      ? `${lLabel(board.locks[state.focusedLockKey].lids[0], state.kidsMode)}: Tap any gold-ringed tile below!`
      : state.selected
        ? `Tap a green hex to place ${TILES[state.selected.tid].name}`
        : state.staged
          ? state.staged.type === 'LIQ'
            ? `Recycling tile — Tap ${state.kidsMode ? 'GO! NEXT TURN' : 'LOCK IN TURN'}`
            : `Move staged! Tap ${state.kidsMode ? 'GO! NEXT TURN' : 'LOCK IN TURN'}`
          : 'Tap a tile below, or tap any board hex to inspect it';

  const iconScale = (hexSize * 0.68) / 48;
  const labelSize = Math.max(6.5, Math.round(hexSize * 0.22));

  return (
    <div
      id="boardWrap"
      ref={wrapRef}
      className={`board-surface relative flex min-h-[290px] max-h-[410px] flex-1 select-none items-center justify-center overflow-hidden ${
        state.scout ? 'scout-mode' : ''
      }`}
    >
      <svg
        id="hexSvg"
        width="100%"
        height="100%"
        viewBox={`0 0 ${dims.width} ${dims.height}`}
        className={enableZoomPan ? 'cursor-grab touch-none active:cursor-grabbing' : 'cursor-pointer touch-manipulation'}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        role="img"
        aria-label={`ECOTONE ${state.tier} hex board with ${board.hexes.length} hexes`}
      >
        <defs>
          <pattern id="foundationHatch" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
            <line x1="0" y1="0" x2="0" y2="6" stroke="#cbd5e1" strokeWidth="1.4" />
          </pattern>
        </defs>

        <g transform={`translate(${cx + viewport.panX}, ${cy + viewport.panY}) scale(${viewport.zoom}) translate(${-cx}, ${-cy})`}>
          {board.hexes.map(([q, r]) => {
            const k = keyOf(q, r);
            const { x: px, y: py } = centers[k];
            const pt = board.grid[k];
            const lock = board.locks[k];
            const isLegal = legalSet.has(k);
            const isFocusedLock = state.focusedLockKey === k;
            const pts = flatTopHexPoints(px, py, hexSize - 1.8);

            if (!pt && lock) {
              const lockWords = lLabel(lock.lids[0], state.kidsMode).split(' ');
              const axesToDraw =
                state.selected && TILES[state.selected.tid].universalBridge ? lock.allAxes : lock.axes;
              return (
                <g key={k} data-hex={k} role="button" aria-label={`Lock ${lock.lids[0]} at ${k}`} onClick={() => handleHexTap(k)}>
                  <polygon
                    points={pts}
                    fill={isFocusedLock ? '#fef08a' : '#1e293b'}
                    stroke={isLegal ? '#22c55e' : '#f59e0b'}
                    strokeWidth={isFocusedLock || isLegal ? 3 : 2.1}
                    strokeDasharray="4 3"
                  />
                  {axesToDraw.map(([a1, a2], idx) => {
                    const [x1, y1] = axialToPixel(a1[0], a1[1], hexSize, cx, cy);
                    const [x2, y2] = axialToPixel(a2[0], a2[1], hexSize, cx, cy);
                    return (
                      <line
                        key={idx}
                        x1={px + (x1 - px) * 0.46}
                        y1={py + (y1 - py) * 0.46}
                        x2={px + (x2 - px) * 0.46}
                        y2={py + (y2 - py) * 0.46}
                        stroke={isLegal ? '#22c55e' : 'rgba(251, 191, 36, 0.78)'}
                        strokeWidth={isLegal ? 2.8 : 2}
                        style={{ pointerEvents: 'none' }}
                      />
                    );
                  })}
                  <text
                    x={px}
                    y={py - hexSize * 0.14}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={labelSize}
                    fontWeight={800}
                    fill={isLegal ? '#4ade80' : isFocusedLock ? '#78350f' : '#fef3c7'}
                    style={{ pointerEvents: 'none' }}
                  >
                    {lockWords[0]}
                  </text>
                  <text
                    x={px}
                    y={py + hexSize * 0.14}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={labelSize}
                    fontWeight={800}
                    fill={isLegal ? '#4ade80' : isFocusedLock ? '#78350f' : '#fef3c7'}
                    style={{ pointerEvents: 'none' }}
                  >
                    {lockWords[1] || 'Lock'}
                  </text>
                  <text
                    x={px}
                    y={py + hexSize * 0.44}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={Math.max(6, labelSize - 1)}
                    fontWeight={700}
                    fill={isFocusedLock ? '#92400e' : '#fcd34d'}
                    style={{ pointerEvents: 'none' }}
                  >
                    {lock.isMultiAxis ? '×2 LOCK' : '+BONUS'}
                  </text>
                </g>
              );
            }

            if (!pt) {
              return (
                <g key={k} data-hex={k} role="button" aria-label={`Empty hex ${k}`} onClick={() => handleHexTap(k)}>
                  <polygon
                    points={pts}
                    fill={isLegal ? '#dcfce7' : '#ffffff'}
                    stroke={isLegal ? '#16a34a' : '#cbd5e1'}
                    strokeWidth={isLegal ? 2.2 : 1.1}
                  />
                </g>
              );
            }

            const td = TILES[pt.tid];
            const isFoundation = pt.remaining > 0;
            const fill = isFoundation
              ? 'url(#foundationHatch)'
              : pt.tid === 'HAZ-01'
                ? '#cbd5e1'
                : PILLAR_FILL[td.pillar];
            const stroke = isLegal && pt.tid === 'HAZ-02' ? '#16a34a' : PILLAR_STROKE[td.pillar];
            const dash =
              td.pillar === 'B' ? '2.5 2.2' : td.pillar === 'T' ? '6 2.5' : td.pillar === 'HAZ' ? '6 3' : undefined;

            return (
              <g key={k} data-hex={k} role="button" aria-label={`${td.name} at ${k}`} onClick={() => handleHexTap(k)}>
                {isFoundation && <polygon points={pts} fill="#f8fafc" />}
                <polygon
                  points={pts}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isLegal && pt.tid === 'HAZ-02' ? 3.2 : isFoundation ? 2 : 2.5}
                  strokeDasharray={dash}
                />
                {/* Colorblind-safe top-vertex pillar pip */}
                {td.pillar === 'H' && (
                  <circle cx={px} cy={py - hexSize * 0.72} r={Math.max(2, hexSize * 0.08)} fill="#0369a1" style={{ pointerEvents: 'none' }} />
                )}
                {td.pillar === 'B' && (
                  <rect
                    x={px - hexSize * 0.07}
                    y={py - hexSize * 0.78}
                    width={hexSize * 0.14}
                    height={hexSize * 0.14}
                    transform={`rotate(45 ${px} ${py - hexSize * 0.71})`}
                    fill="#14532d"
                    style={{ pointerEvents: 'none' }}
                  />
                )}
                {td.pillar === 'T' && (
                  <rect
                    x={px - hexSize * 0.08}
                    y={py - hexSize * 0.78}
                    width={hexSize * 0.16}
                    height={hexSize * 0.12}
                    fill="#334155"
                    style={{ pointerEvents: 'none' }}
                  />
                )}

                <g
                  transform={`translate(${px}, ${py - hexSize * 0.13}) scale(${iconScale})`}
                  style={{ opacity: isFoundation ? 0.55 : 1, pointerEvents: 'none' }}
                >
                  <TileArt tid={pt.tid} />
                </g>

                <text
                  x={px}
                  y={py + hexSize * 0.43}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={labelSize}
                  fontWeight={700}
                  fill={isFoundation ? '#64748b' : '#0f172a'}
                  style={{ pointerEvents: 'none' }}
                >
                  {tShort(pt.tid, state.kidsMode)}
                </text>

                {isFoundation && (
                  <g style={{ pointerEvents: 'none' }}>
                    <circle cx={px + hexSize * 0.42} cy={py - hexSize * 0.42} r={hexSize * 0.24} fill="#0f172a" />
                    <text
                      x={px + hexSize * 0.42}
                      y={py - hexSize * 0.41}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={Math.max(7.5, hexSize * 0.25)}
                      fontWeight={800}
                      fill="#ffffff"
                    >
                      {pt.remaining}t
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Partner Ghost, Tutor TIP, and Your Staged Move */}
          {!state.scout && state.partnerGhost && centers[state.partnerGhost.k] && (
            <g style={{ pointerEvents: 'none' }} data-overlay="partner-ghost">
              <polygon
                points={flatTopHexPoints(centers[state.partnerGhost.k].x, centers[state.partnerGhost.k].y, hexSize - 2.6)}
                fill="rgba(224, 242, 254, 0.94)"
                stroke="#0284c7"
                strokeWidth={2.6}
                strokeDasharray="5 3"
              />
              <g
                transform={`translate(${centers[state.partnerGhost.k].x}, ${centers[state.partnerGhost.k].y - hexSize * 0.13}) scale(${iconScale})`}
                style={{ opacity: 0.6 }}
              >
                <TileArt tid={state.partnerGhost.tid} />
              </g>
              <text
                x={centers[state.partnerGhost.k].x}
                y={centers[state.partnerGhost.k].y + hexSize * 0.43}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={Math.max(6, Math.round(hexSize * 0.19))}
                fontWeight={800}
                fill="#0369a1"
              >
                {`${state.kidsMode ? 'BUDDY' : 'BOT'} · ${tShort(state.partnerGhost.tid, state.kidsMode)}`}
              </text>
            </g>
          )}

          {!state.scout &&
            state.tutorTip &&
            centers[state.tutorTip.k] &&
            (!state.staged || !('k' in state.staged) || state.staged.k !== state.tutorTip.k) && (
              <g style={{ pointerEvents: 'none' }} data-overlay="tutor-tip">
                <polygon
                  points={flatTopHexPoints(centers[state.tutorTip.k].x, centers[state.tutorTip.k].y, hexSize - 2.4)}
                  fill="rgba(254, 243, 199, 0.92)"
                  stroke="#d97706"
                  strokeWidth={3.2}
                  strokeDasharray="6 3"
                />
                <g
                  transform={`translate(${centers[state.tutorTip.k].x}, ${centers[state.tutorTip.k].y - hexSize * 0.13}) scale(${iconScale})`}
                >
                  <TileArt tid={state.tutorTip.tid} />
                </g>
                <text
                  x={centers[state.tutorTip.k].x}
                  y={centers[state.tutorTip.k].y + hexSize * 0.43}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={Math.max(6.2, Math.round(hexSize * 0.21))}
                  fontWeight={800}
                  fill="#92400e"
                >
                  {`TIP: ${tShort(state.tutorTip.tid, state.kidsMode)}`}
                </text>
              </g>
            )}

          {!state.scout && state.staged && 'k' in state.staged && centers[state.staged.k] && (
            <g style={{ pointerEvents: 'none' }} data-overlay="staged-you">
              <polygon
                points={flatTopHexPoints(centers[state.staged.k].x, centers[state.staged.k].y, hexSize - 2.2)}
                fill="rgba(220, 252, 231, 0.96)"
                stroke="#14532d"
                strokeWidth={3.2}
              />
              <g
                transform={`translate(${centers[state.staged.k].x}, ${centers[state.staged.k].y - hexSize * 0.13}) scale(${iconScale})`}
              >
                <TileArt tid={state.staged.tid} />
              </g>
              <text
                x={centers[state.staged.k].x}
                y={centers[state.staged.k].y + hexSize * 0.42}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={Math.max(6.5, Math.round(hexSize * 0.22))}
                fontWeight={800}
                fill="#14532d"
              >
                {`YOU: ${tShort(state.staged.tid, state.kidsMode)}`}
              </text>
            </g>
          )}

          {/* Animated floating +VP maturation popups */}
          {popups.map((p) => {
            const c = centers[p.k];
            if (!c) return null;
            return (
              <g key={p.id} transform={`translate(${c.x}, ${c.y - 10})`} className="vp-floater">
                <text
                  x={1}
                  y={1}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={800}
                  fill="#ffffff"
                >
                  {p.text}
                </text>
                <text textAnchor="middle" fontSize={12} fontWeight={800} fill={p.color}>
                  {p.text}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* Top instruction pill */}
      <div
        id="boardBanner"
        className={`pointer-events-none absolute left-1/2 top-1.5 max-w-[94%] -translate-x-1/2 truncate rounded-full px-3 py-1 text-[11px] font-semibold text-white ${
          state.scout ? 'bg-orange-600' : 'bg-slate-900/85'
        }`}
      >
        {bannerText}
      </div>

      {/* Basin Zoom/Pan controls (shown when enableZoomPan is true) */}
      {enableZoomPan && (
        <div className="absolute bottom-2 right-2 flex items-center gap-1 rounded-lg border border-slate-300 bg-white/95 p-1 shadow-sm">
          <button
            id="btnZoomOut"
            type="button"
            className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-slate-50 text-sm font-bold text-slate-700 hover:bg-slate-100"
            onClick={() => updateViewport({ ...viewport, zoom: viewport.zoom - 0.25 })}
            aria-label="Zoom out"
          >
            −
          </button>
          <button
            id="btnZoomReset"
            type="button"
            className="h-7 rounded border border-slate-200 bg-slate-50 px-1.5 text-[10px] font-extrabold text-slate-700 hover:bg-slate-100 tabular-nums"
            onClick={() => updateViewport({ zoom: 1, panX: 0, panY: 0 })}
            aria-label="Reset zoom"
          >
            {Math.round(viewport.zoom * 100)}%
          </button>
          <button
            id="btnZoomIn"
            type="button"
            className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-slate-50 text-sm font-bold text-slate-700 hover:bg-slate-100"
            onClick={() => updateViewport({ ...viewport, zoom: viewport.zoom + 0.25 })}
            aria-label="Zoom in"
          >
            +
          </button>
        </div>
      )}
    </div>
  );
}
