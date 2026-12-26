import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  MITIGATION_SET,
  TILES,
  type GameState,
  type HexKey,
  type MaturationPopup,
  type Pillar,
  type ViewportState,
} from '../contracts';
import { axialToPixel, flatTopHexPoints, hexDist, keyOf, neighborsOf, parseKey } from '../engine/hex';
import { legalHexesFor } from '../engine/locks';
import {
  AVAILABLE_TERRAIN_ASSETS,
  AVAILABLE_TILE_ASSETS,
  terrainAssetUrl,
  tileAssetUrl,
} from '../utils/assetRegistry';
import { lLabel, tShort } from '../utils/labels';
import { TileArt } from './TileIcon';

export interface BoardBannerState {
  text: string;
  tone?: 'dark' | 'scout' | 'preview' | 'flash' | 'coach';
  onDismiss?: () => void;
}

interface HexBoardProps {
  state: GameState;
  popups: MaturationPopup[];
  justMaturedKeys?: ReadonlySet<HexKey>;
  lockRippleKeys?: ReadonlySet<HexKey>;
  onHexClick: (k: HexKey) => void;
  onViewportChange?: (vp: ViewportState) => void;
  enableZoomPan?: boolean;
  topLeftOverlay?: ReactNode;
  topRightOverlay?: ReactNode;
  bottomLeftOverlay?: ReactNode;
  bottomRightOverlay?: ReactNode;
  floatingTipOverlay?: ReactNode;
  topBanner?: BoardBannerState | null;
}

// ART_DIRECTION.md Pillar Identity Palette (Layer 2)
const PILLAR_FILL: Record<Pillar, string> = {
  H: '#E4F2F5',
  B: '#E8F3E8',
  T: '#FBF3E0',
  HAZ: '#F3E7D3',
};

const PILLAR_STROKE: Record<Pillar, string> = {
  H: '#1F7A8C',
  B: '#3A7D44',
  T: '#C88A24',
  HAZ: '#B45309',
};

const PILLAR_DASH: Record<Pillar, string | undefined> = {
  H: undefined, // Solid 2.5px
  B: '2.5 3', // Dotted 2.5px
  T: '6 3', // Dashed 2.5px
  HAZ: '4 3', // Caution dashed
};

export function HexBoard({
  state,
  popups,
  justMaturedKeys,
  lockRippleKeys,
  onHexClick,
  onViewportChange,
  enableZoomPan = false,
  topLeftOverlay,
  topRightOverlay,
  bottomLeftOverlay,
  bottomRightOverlay,
  floatingTipOverlay,
  topBanner,
}: HexBoardProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState({ width: 390, height: 340 });
  const [viewport, setViewport] = useState<ViewportState>({ zoom: 1, panX: 0, panY: 0 });
  const [failedTiles, setFailedTiles] = useState<ReadonlySet<string>>(() => new Set());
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

  const markTileFailed = (tid: string) => {
    setFailedTiles((prev) => {
      if (prev.has(tid)) return prev;
      const next = new Set(prev);
      next.add(tid);
      return next;
    });
  };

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
    15,
    Math.min((dims.width - 20) / (cols * 1.5), (dims.height - 46) / (rows * Math.sqrt(3))),
  );
  const cx = dims.width / 2;
  const cy = dims.height / 2;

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

  const hexSet = useMemo(() => {
    const s = new Set<HexKey>();
    for (const [q, r] of board.hexes) s.add(keyOf(q, r));
    return s;
  }, [board.hexes]);

  const maturedPlayerKeys = useMemo(() => {
    const s = new Set<HexKey>();
    for (const [k, pt] of Object.entries(board.grid)) {
      if (TILES[pt.tid].rarity !== 'ANCHOR' && pt.remaining === 0) {
        s.add(k);
      }
    }
    return s;
  }, [board.grid]);

  const unbufferedHazardKeys = useMemo(() => {
    const out = new Set<HexKey>();
    const waters: [number, number][] = [];
    const bioRemFungiKeys: HexKey[] = [];

    for (const [k, pt] of Object.entries(board.grid)) {
      if (pt.tid === 'HAZ-02') out.add(k);
      if (pt.tid === 'TER-01' || pt.tid === 'TER-02') {
        const [wq, wr] = parseKey(k);
        waters.push([wq, wr]);
      }
      if (maturedPlayerKeys.has(k) && TILES[pt.tid].cancelsAdjHazard) {
        bioRemFungiKeys.push(k);
      }
    }

    const resB1CanceledHazards = new Set<HexKey>();
    for (const fk of bioRemFungiKeys) {
      const [fq, fr] = parseKey(fk);
      const adjHaz = neighborsOf(fq, fr, hexSet).find(
        ([, , nk]) => board.grid[nk]?.tid === 'HAZ-01' && !resB1CanceledHazards.has(nk),
      );
      if (adjHaz) resB1CanceledHazards.add(adjHaz[2]);
    }

    for (const [k, pt] of Object.entries(board.grid)) {
      if (pt.tid !== 'HAZ-01' || resB1CanceledHazards.has(k)) continue;
      const [q, r] = parseKey(k);
      const buffered = neighborsOf(q, r, hexSet).some(([nq, nr, nk]) => {
        if (!maturedPlayerKeys.has(nk)) return false;
        if (!MITIGATION_SET.has(board.grid[nk].tid)) return false;
        return waters.some((w) => hexDist([nq, nr], w) <= 1);
      });
      if (!buffered) out.add(k);
    }

    return out;
  }, [board.grid, hexSet, maturedPlayerKeys]);

  const clusterEdges = useMemo(() => {
    const r = hexSize - 1.9;
    const posDirs: readonly [number, number, number, number][] = [
      [1, 0, 0, 1],
      [0, 1, 1, 2],
      [1, -1, 5, 0],
    ];
    const vertex = (x: number, y: number, i: number): [number, number] => {
      const ang = (Math.PI / 180) * (60 * i);
      return [x + r * Math.cos(ang), y + r * Math.sin(ang)];
    };
    const edges: { key: string; pillar: Pillar; x1: number; y1: number; x2: number; y2: number }[] = [];

    for (const [q, rq] of board.hexes) {
      const k = keyOf(q, rq);
      if (!maturedPlayerKeys.has(k)) continue;
      const tdA = TILES[board.grid[k].tid];
      const c = centers[k];
      if (!c) continue;

      for (const [dq, dr, v1, v2] of posDirs) {
        const nk = keyOf(q + dq, rq + dr);
        if (!maturedPlayerKeys.has(nk)) continue;
        const tdB = TILES[board.grid[nk].tid];
        if (tdA.pillar !== tdB.pillar && !tdA.universalBridge && !tdB.universalBridge) continue;
        const pil: Pillar = tdA.universalBridge && !tdB.universalBridge ? tdB.pillar : tdA.pillar;
        const [ax, ay] = vertex(c.x, c.y, v1);
        const [bx, by] = vertex(c.x, c.y, v2);
        edges.push({
          key: `${k}|${nk}`,
          pillar: pil,
          x1: ax + (bx - ax) * 0.12,
          y1: ay + (by - ay) * 0.12,
          x2: ax + (bx - ax) * 0.88,
          y2: ay + (by - ay) * 0.88,
        });
      }
    }
    return edges;
  }, [board.grid, board.hexes, centers, hexSize, maturedPlayerKeys]);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!enableZoomPan) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 1) {
      suppressClickRef.current = false;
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
    if (!ds.moved && Math.hypot(dx, dy) > 8) {
      ds.moved = true;
      suppressClickRef.current = true;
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
      }, 140);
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

  const iconScale = (hexSize * 0.64) / 48;
  const labelSize = Math.max(6.2, Math.round(hexSize * 0.21));
  const useSoilTex = AVAILABLE_TERRAIN_ASSETS.has('soil');
  const useMeadowTex = AVAILABLE_TERRAIN_ASSETS.has('meadow');
  const useRiverTex = AVAILABLE_TERRAIN_ASSETS.has('river');
  const useBlightTex = AVAILABLE_TERRAIN_ASSETS.has('blight');

  const renderLabelPill = (px: number, py: number, text: string, color: string, fSize = labelSize, yOffset = hexSize * 0.43) => {
    const pillW = Math.min(hexSize * 1.48, Math.max(hexSize * 0.72, text.length * fSize * 0.62 + 8));
    const pillH = fSize + 4;
    return (
      <g style={{ pointerEvents: 'none' }}>
        <rect
          x={px - pillW / 2}
          y={py + yOffset - pillH / 2}
          width={pillW}
          height={pillH}
          rx={pillH / 2}
          fill="rgba(253, 251, 246, 0.92)"
          stroke="rgba(221, 212, 193, 0.85)"
          strokeWidth={0.7}
        />
        <text
          x={px}
          y={py + yOffset}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={fSize}
          fontWeight={800}
          fill={color}
        >
          {text}
        </text>
      </g>
    );
  };

  return (
    <div
      id="boardWrap"
      ref={wrapRef}
      className={`board-surface relative flex min-h-0 flex-1 select-none items-center justify-center overflow-hidden ${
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
            <line x1="0" y1="0" x2="0" y2="6" stroke="#c8bc9f" strokeWidth="1.2" />
          </pattern>
          <linearGradient id="riverShimmerGrad" x1="0%" y1="0%" x2="100%" y2="25%">
            <stop offset="0%" stopColor="#FDFBF6" stopOpacity={0} />
            <stop offset="50%" stopColor="#FDFBF6" stopOpacity={0.72} />
            <stop offset="100%" stopColor="#FDFBF6" stopOpacity={0} />
          </linearGradient>
          {board.hexes.map(([q, r]) => {
            const k = keyOf(q, r);
            const { x: px, y: py } = centers[k];
            return (
              <clipPath key={`clip-${k}`} id={`hex-clip-${k.replace(/,/g, '_')}`}>
                <polygon points={flatTopHexPoints(px, py, hexSize - 2.1)} />
              </clipPath>
            );
          })}
        </defs>

        <g transform={`translate(${cx + viewport.panX}, ${cy + viewport.panY}) scale(${viewport.zoom}) translate(${-cx}, ${-cy})`}>
          {board.hexes.map(([q, r]) => {
            const k = keyOf(q, r);
            const clipId = `url(#hex-clip-${k.replace(/,/g, '_')})`;
            const { x: px, y: py } = centers[k];
            const pt = board.grid[k];
            const lock = board.locks[k];
            const isLegal = legalSet.has(k);
            const isFocusedLock = state.focusedLockKey === k;
            const pts = flatTopHexPoints(px, py, hexSize - 1.9);

            // Empty Lock Hex
            if (!pt && lock) {
              const lockWords = lLabel(lock.lids[0], state.kidsMode).split(' ');
              const axesToDraw =
                state.selected && TILES[state.selected.tid].universalBridge ? lock.allAxes : lock.axes;
              return (
                <g
                  key={k}
                  data-hex={k}
                  data-legal={isLegal ? 'true' : undefined}
                  role="button"
                  aria-label={`Lock ${lock.lids[0]} at ${k}`}
                  onClick={() => handleHexTap(k)}
                >
                  <polygon
                    points={pts}
                    fill={isFocusedLock ? '#FEF3C7' : '#2C352E'}
                    stroke={isLegal ? '#2E9E5B' : '#E5A93C'}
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
                        stroke={isLegal ? '#2E9E5B' : 'rgba(229, 169, 60, 0.82)'}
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
                    fill={isLegal ? '#86EFAC' : isFocusedLock ? '#78350F' : '#FBF3E0'}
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
                    fill={isLegal ? '#86EFAC' : isFocusedLock ? '#78350F' : '#FBF3E0'}
                    style={{ pointerEvents: 'none' }}
                  >
                    {lockWords[1] || 'Lock'}
                  </text>
                  <text
                    x={px}
                    y={py + hexSize * 0.44}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={Math.max(5.8, labelSize - 0.8)}
                    fontWeight={700}
                    fill={isFocusedLock ? '#92400E' : '#E5A93C'}
                    style={{ pointerEvents: 'none' }}
                  >
                    {lock.isMultiAxis ? '×2 LOCK' : '+BONUS'}
                  </text>
                </g>
              );
            }

            // Empty Terrain Hex (Layer 1 soil/meadow texture + Layer 2 legal ring)
            if (!pt) {
              const adjMatured = neighborsOf(q, r, hexSet).some(([, , nk]) => maturedPlayerKeys.has(nk));
              const showMeadow = adjMatured && useMeadowTex && !failedTiles.has('terrain:meadow');
              const showSoil = (!adjMatured || !showMeadow) && useSoilTex && !failedTiles.has('terrain:soil');
              return (
                <g
                  key={k}
                  data-hex={k}
                  data-legal={isLegal ? 'true' : undefined}
                  role="button"
                  aria-label={`Empty hex ${k}`}
                  onClick={() => handleHexTap(k)}
                >
                  <polygon points={pts} fill={adjMatured ? '#DCE8D0' : '#E3D9C4'} />
                  {showMeadow && (
                    <image
                      href={terrainAssetUrl('meadow')}
                      x={px - hexSize}
                      y={py - hexSize}
                      width={hexSize * 2}
                      height={hexSize * 2}
                      preserveAspectRatio="xMidYMid slice"
                      clipPath={clipId}
                      onError={() => markTileFailed('terrain:meadow')}
                      style={{ pointerEvents: 'none', opacity: 0.92 }}
                    />
                  )}
                  {showSoil && (
                    <image
                      href={terrainAssetUrl('soil')}
                      x={px - hexSize}
                      y={py - hexSize}
                      width={hexSize * 2}
                      height={hexSize * 2}
                      preserveAspectRatio="xMidYMid slice"
                      clipPath={clipId}
                      onError={() => markTileFailed('terrain:soil')}
                      style={{ pointerEvents: 'none', opacity: adjMatured ? 0.45 : 0.92 }}
                    />
                  )}
                  <polygon
                    points={pts}
                    fill={isLegal ? 'rgba(58, 125, 68, 0.22)' : 'transparent'}
                    stroke={isLegal ? '#2E9E5B' : adjMatured ? '#B6C9A8' : '#CFC5B0'}
                    strokeWidth={isLegal ? 2.4 : 1.1}
                  />
                </g>
              );
            }

            // Placed Tile (Strict 3-Layer Hierarchy)
            const td = TILES[pt.tid];
            const isFoundation = pt.remaining > 0;
            const isRiver = pt.tid === 'TER-01' || pt.tid === 'TER-02';
            const isBlight = pt.tid === 'HAZ-02';
            const isUnbufferedHazard = unbufferedHazardKeys.has(k);
            const isJustMatured = !isFoundation && Boolean(justMaturedKeys?.has(k));
            const hasWebp = AVAILABLE_TILE_ASSETS.has(pt.tid) && !failedTiles.has(pt.tid);
            const stroke = isLegal && isBlight ? '#2E9E5B' : PILLAR_STROKE[td.pillar];
            const dash = PILLAR_DASH[td.pillar];
            const baseFill = isRiver
              ? '#B8D5DC'
              : isBlight || pt.tid === 'HAZ-01'
                ? '#C7C2B8'
                : hasWebp
                  ? '#F6F2E8'
                  : PILLAR_FILL[td.pillar];

            const totalT = Math.max(pt.remaining, state.tier === 'site' ? 1 : td.turns || 1);
            const bx = px + hexSize * 0.42;
            const by = py - hexSize * 0.42;
            const badgeR = hexSize * 0.24;
            const ringR = badgeR + 1.5;
            const circ = 2 * Math.PI * ringR;
            const frac = Math.min(1, pt.remaining / totalT);

            const tileArtNode = hasWebp ? (
              <image
                href={tileAssetUrl(pt.tid)}
                x={px - hexSize * 1.02}
                y={py - hexSize * 1.02}
                width={hexSize * 2.04}
                height={hexSize * 2.04}
                preserveAspectRatio="xMidYMid slice"
                clipPath={clipId}
                className={isFoundation ? 'foundation-art' : undefined}
                onError={() => markTileFailed(pt.tid)}
                style={{ pointerEvents: 'none' }}
              />
            ) : (
              <g
                transform={`translate(${px}, ${py - hexSize * 0.13}) scale(${iconScale})`}
                className={isFoundation ? 'foundation-art' : undefined}
                style={{ pointerEvents: 'none' }}
              >
                <TileArt tid={pt.tid} />
              </g>
            );

            return (
              <g
                key={k}
                data-hex={k}
                data-legal={isLegal ? 'true' : undefined}
                role="button"
                aria-label={`${td.name} at ${k}`}
                onClick={() => handleHexTap(k)}
              >
                {/* Layer 1: Illustrated Art (Hex-Masked WebP or SVG fallback) */}
                <polygon points={pts} fill={baseFill} />
                {isRiver && useRiverTex && !failedTiles.has('terrain:river') && (
                  <image
                    href={terrainAssetUrl('river')}
                    x={px - hexSize}
                    y={py - hexSize}
                    width={hexSize * 2}
                    height={hexSize * 2}
                    preserveAspectRatio="xMidYMid slice"
                    clipPath={clipId}
                    onError={() => markTileFailed('terrain:river')}
                    style={{ pointerEvents: 'none', opacity: 0.9 }}
                  />
                )}
                {isBlight && useBlightTex && !failedTiles.has('terrain:blight') && (
                  <image
                    href={terrainAssetUrl('blight')}
                    x={px - hexSize}
                    y={py - hexSize}
                    width={hexSize * 2}
                    height={hexSize * 2}
                    preserveAspectRatio="xMidYMid slice"
                    clipPath={clipId}
                    onError={() => markTileFailed('terrain:blight')}
                    style={{ pointerEvents: 'none', opacity: 0.9 }}
                  />
                )}
                {isFoundation ? (
                  tileArtNode
                ) : (
                  <g
                    className={isJustMatured ? 'hex-mature-bloom' : undefined}
                    data-matured-bloom={isJustMatured ? 'true' : undefined}
                    style={{ pointerEvents: 'none' }}
                  >
                    {tileArtNode}
                  </g>
                )}

                {isRiver && (
                  <g clipPath={clipId} data-overlay="river-shimmer" style={{ pointerEvents: 'none' }}>
                    <rect
                      x={px - hexSize}
                      y={py - hexSize}
                      width={hexSize * 2}
                      height={hexSize * 2}
                      fill="url(#riverShimmerGrad)"
                      className="river-shimmer"
                    />
                  </g>
                )}

                {isFoundation && (
                  <polygon
                    points={pts}
                    fill="url(#foundationHatch)"
                    opacity={0.48}
                    style={{ pointerEvents: 'none' }}
                  />
                )}

                {/* Layer 2: Pillar Identity Rim (solid / dotted / dashed) + top-vertex pip */}
                <polygon
                  points={pts}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={isLegal && isBlight ? 3.2 : isFoundation ? 2 : 2.5}
                  strokeDasharray={dash}
                  style={{ pointerEvents: 'none' }}
                />
                {isUnbufferedHazard && (
                  <polygon
                    points={flatTopHexPoints(px, py, hexSize - 0.5)}
                    fill="none"
                    stroke="#B45309"
                    strokeWidth={2}
                    strokeDasharray="4 3"
                    opacity={0.92}
                    data-overlay="hazard-halo"
                    style={{ pointerEvents: 'none' }}
                  />
                )}
                {td.pillar === 'H' && (
                  <circle cx={px} cy={py - hexSize * 0.72} r={Math.max(2, hexSize * 0.08)} fill="#1F7A8C" style={{ pointerEvents: 'none' }} />
                )}
                {td.pillar === 'B' && (
                  <rect
                    x={px - hexSize * 0.07}
                    y={py - hexSize * 0.78}
                    width={hexSize * 0.14}
                    height={hexSize * 0.14}
                    transform={`rotate(45 ${px} ${py - hexSize * 0.71})`}
                    fill="#3A7D44"
                    style={{ pointerEvents: 'none' }}
                  />
                )}
                {td.pillar === 'T' && (
                  <rect
                    x={px - hexSize * 0.08}
                    y={py - hexSize * 0.78}
                    width={hexSize * 0.16}
                    height={hexSize * 0.12}
                    fill="#C88A24"
                    style={{ pointerEvents: 'none' }}
                  />
                )}

                {/* Layer 3: Tactical Telemetry (label pill + foundation countdown ring) */}
                {renderLabelPill(
                  px,
                  py,
                  tShort(pt.tid, state.kidsMode),
                  isFoundation ? '#5C665B' : '#232B24',
                )}

                {isFoundation && (
                  <g data-overlay="foundation-ring" style={{ pointerEvents: 'none' }}>
                    <circle cx={bx} cy={by} r={badgeR} fill="#232B24" />
                    <circle
                      cx={bx}
                      cy={by}
                      r={ringR}
                      fill="none"
                      stroke="rgba(253, 251, 246, 0.28)"
                      strokeWidth={2}
                    />
                    <circle
                      cx={bx}
                      cy={by}
                      r={ringR}
                      fill="none"
                      stroke="#E5A93C"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeDasharray={circ}
                      strokeDashoffset={circ * (1 - frac)}
                      transform={`rotate(-90 ${bx} ${by})`}
                    />
                    <text
                      x={bx}
                      y={by + 0.3}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={Math.max(7.2, hexSize * 0.24)}
                      fontWeight={800}
                      fill="#FDFBF6"
                    >
                      {pt.remaining}t
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Layer 2: Adjacent same-pillar cluster connecting edge glow */}
          {clusterEdges.map((e) => (
            <g key={e.key} data-cluster-edge={e.pillar} style={{ pointerEvents: 'none' }}>
              <line
                x1={e.x1}
                y1={e.y1}
                x2={e.x2}
                y2={e.y2}
                stroke={PILLAR_STROKE[e.pillar]}
                strokeWidth={5}
                strokeOpacity={0.34}
                strokeLinecap="round"
              />
              <line
                x1={e.x1}
                y1={e.y1}
                x2={e.x2}
                y2={e.y2}
                stroke={PILLAR_FILL[e.pillar]}
                strokeWidth={1.8}
                strokeOpacity={0.95}
                strokeLinecap="round"
              />
            </g>
          ))}

          {/* Layer 3: Ecological Lock latch expanding ripples (450ms) */}
          {lockRippleKeys &&
            [...lockRippleKeys].map((rk) => {
              const c = centers[rk];
              if (!c) return null;
              return (
                <g key={`lock-ripple-${rk}`} data-overlay="lock-ripple" style={{ pointerEvents: 'none' }}>
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={hexSize * 0.9}
                    fill="none"
                    stroke="#2E9E5B"
                    strokeWidth={3.5}
                    className="lock-ripple-ring"
                  />
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={hexSize * 0.72}
                    fill="none"
                    stroke="#E5A93C"
                    strokeWidth={2.5}
                    className="lock-ripple-ring-inner"
                  />
                </g>
              );
            })}

          {/* Layer 3: Partner Ghost (#2563EB), Tutor TIP (#D97706), and Your Staged Move */}
          {!state.scout && state.partnerGhost && centers[state.partnerGhost.k] && (
            <g style={{ pointerEvents: 'none' }} data-overlay="partner-ghost">
              {(() => {
                const { x, y } = centers[state.partnerGhost.k];
                const gTid = state.partnerGhost.tid;
                const gWebp = AVAILABLE_TILE_ASSETS.has(gTid) && !failedTiles.has(gTid);
                const gClip = `url(#hex-clip-${state.partnerGhost.k.replace(/,/g, '_')})`;
                return (
                  <>
                    <polygon
                      points={flatTopHexPoints(x, y, hexSize - 2.4)}
                      fill="rgba(239, 246, 255, 0.88)"
                      stroke="#2563EB"
                      strokeWidth={2.5}
                      strokeDasharray="5 3"
                    />
                    {gWebp ? (
                      <image
                        href={tileAssetUrl(gTid)}
                        x={x - hexSize}
                        y={y - hexSize}
                        width={hexSize * 2}
                        height={hexSize * 2}
                        preserveAspectRatio="xMidYMid slice"
                        clipPath={gClip}
                        opacity={0.62}
                      />
                    ) : (
                      <g transform={`translate(${x}, ${y - hexSize * 0.13}) scale(${iconScale})`} style={{ opacity: 0.62 }}>
                        <TileArt tid={gTid} />
                      </g>
                    )}
                    {renderLabelPill(
                      x,
                      y,
                      `${state.kidsMode ? 'BUDDY' : 'BOT'}:${tShort(gTid, state.kidsMode)}`,
                      '#1D4ED8',
                      Math.max(5.4, Math.round(hexSize * 0.165)),
                    )}
                    {state.partnerGhost.type === 'BUY' && (
                      <g>
                        <rect
                          x={x - hexSize * 0.34}
                          y={y - hexSize * 0.66}
                          width={hexSize * 0.68}
                          height={Math.max(10, hexSize * 0.28)}
                          rx={5}
                          fill="#2563EB"
                        />
                        <text
                          x={x}
                          y={y - hexSize * 0.52}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize={Math.max(6, hexSize * 0.18)}
                          fontWeight={800}
                          fill="#ffffff"
                        >
                          {`−${state.partnerGhost.cost} Cr`}
                        </text>
                      </g>
                    )}
                  </>
                );
              })()}
            </g>
          )}

          {!state.scout &&
            state.tutorTip &&
            centers[state.tutorTip.k] &&
            (!state.staged || !('k' in state.staged) || state.staged.k !== state.tutorTip.k) && (
              <g style={{ pointerEvents: 'none' }} data-overlay="tutor-tip">
                {(() => {
                  const { x, y } = centers[state.tutorTip.k];
                  const tTid = state.tutorTip.tid;
                  const tWebp = AVAILABLE_TILE_ASSETS.has(tTid) && !failedTiles.has(tTid);
                  const tClip = `url(#hex-clip-${state.tutorTip.k.replace(/,/g, '_')})`;
                  return (
                    <>
                      <polygon
                        points={flatTopHexPoints(x, y, hexSize - 2.2)}
                        fill="rgba(251, 243, 224, 0.90)"
                        stroke="#D97706"
                        strokeWidth={3.2}
                        strokeDasharray="6 3"
                        className="tip-ring-pulse"
                      />
                      {tWebp ? (
                        <image
                          href={tileAssetUrl(tTid)}
                          x={x - hexSize}
                          y={y - hexSize}
                          width={hexSize * 2}
                          height={hexSize * 2}
                          preserveAspectRatio="xMidYMid slice"
                          clipPath={tClip}
                          opacity={0.85}
                        />
                      ) : (
                        <g transform={`translate(${x}, ${y - hexSize * 0.13}) scale(${iconScale})`}>
                          <TileArt tid={tTid} />
                        </g>
                      )}
                      {renderLabelPill(
                        x,
                        y,
                        `TIP: ${tShort(tTid, state.kidsMode)}`,
                        '#92400E',
                        Math.max(6, Math.round(hexSize * 0.19)),
                      )}
                    </>
                  );
                })()}
              </g>
            )}

          {!state.scout && state.staged && 'k' in state.staged && centers[state.staged.k] && (
            <g style={{ pointerEvents: 'none' }} data-overlay="staged-you">
              {(() => {
                const { x, y } = centers[state.staged.k];
                const sTid = state.staged.tid;
                const sWebp = AVAILABLE_TILE_ASSETS.has(sTid) && !failedTiles.has(sTid);
                const sClip = `url(#hex-clip-${state.staged.k.replace(/,/g, '_')})`;
                return (
                  <>
                    <polygon
                      points={flatTopHexPoints(x, y, hexSize - 2)}
                      fill="rgba(220, 232, 208, 0.95)"
                      stroke="#264B34"
                      strokeWidth={3.2}
                    />
                    {sWebp ? (
                      <image
                        href={tileAssetUrl(sTid)}
                        x={x - hexSize}
                        y={y - hexSize}
                        width={hexSize * 2}
                        height={hexSize * 2}
                        preserveAspectRatio="xMidYMid slice"
                        clipPath={sClip}
                      />
                    ) : (
                      <g transform={`translate(${x}, ${y - hexSize * 0.13}) scale(${iconScale})`}>
                        <TileArt tid={sTid} />
                      </g>
                    )}
                    {renderLabelPill(
                      x,
                      y,
                      `YOU: ${tShort(sTid, state.kidsMode)}`,
                      '#264B34',
                      Math.max(6.2, Math.round(hexSize * 0.2)),
                    )}
                  </>
                );
              })()}
            </g>
          )}

          {/* Animated floating +VP maturation popups */}
          {popups.map((p) => {
            const c = centers[p.k];
            if (!c) return null;
            return (
              <g key={p.id} transform={`translate(${c.x}, ${c.y - 10})`} className="vp-floater">
                <text x={1} y={1} textAnchor="middle" fontSize={12} fontWeight={800} fill="#FDFBF6">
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

      {/* Top-left floating chip slot (Grants) */}
      {topLeftOverlay && (
        <div className="absolute left-2 top-2 z-20 flex items-center gap-1">{topLeftOverlay}</div>
      )}

      {/* Top-right floating chip slot (Basin Lab & Contracts) */}
      {topRightOverlay && (
        <div className="absolute right-2 top-2 z-20 flex items-center gap-1">{topRightOverlay}</div>
      )}

      {/* Contextual top banner (shown only when active — never blocks idle map) */}
      {topBanner && (
        <div
          id="boardBanner"
          className={`absolute left-1/2 z-20 flex max-w-[94%] -translate-x-1/2 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold shadow-sm ${
            state.tier === 'site' ? 'top-2' : 'top-10'
          } ${
            topBanner.tone === 'scout'
              ? 'border-[#F3E7D3] bg-[#C2410C] text-[#FDFBF6]'
              : topBanner.tone === 'preview'
                ? 'border-[#8FB6D9] bg-[#EDF4FA]/95 text-[#1E4B78]'
                : topBanner.tone === 'flash'
                  ? 'border-[#96C09A] bg-eco-bioSoft/95 text-eco-primary'
                  : topBanner.tone === 'coach'
                    ? 'border-[#DFB968] bg-eco-techSoft/95 text-[#5C3D0B]'
                    : 'border-transparent bg-[#232B24]/85 text-[#FDFBF6]'
          } ${topBanner.onDismiss ? 'pointer-events-auto' : 'pointer-events-none'}`}
        >
          <span className="truncate">{topBanner.text}</span>
          {topBanner.onDismiss && (
            <button
              type="button"
              onClick={topBanner.onDismiss}
              aria-label="Dismiss message"
              className="shrink-0 rounded-full px-1 text-[12px] font-extrabold leading-none opacity-80 hover:opacity-100"
            >
              ×
            </button>
          )}
        </div>
      )}

      {/* Floating Tutor Tip overlay anchored above corner chips (zero layout jump) */}
      {floatingTipOverlay && (
        <div className="absolute bottom-11 left-2 right-2 z-30">{floatingTipOverlay}</div>
      )}

      {/* Bottom-left floating chip slot (Teammate Bot pivot chip) */}
      {bottomLeftOverlay && (
        <div className="absolute bottom-2 left-2 z-20">{bottomLeftOverlay}</div>
      )}

      {/* Bottom-right floating bar (Basin Zoom/Pan beside Scout — single sleek row) */}
      {(enableZoomPan || bottomRightOverlay) && (
        <div className="absolute bottom-2 right-2 z-20 flex items-center gap-1">
          {enableZoomPan && (
            <div className="flex items-center gap-0.5 rounded-full border border-eco-border bg-eco-surface/95 p-0.5 shadow-sm backdrop-blur-sm">
              <button
                id="btnZoomOut"
                type="button"
                className="flex h-6 w-6 items-center justify-center rounded-full border border-eco-border bg-eco-bg text-xs font-bold text-eco-ink hover:bg-eco-soil/50"
                onClick={() => updateViewport({ ...viewport, zoom: viewport.zoom - 0.25 })}
                aria-label="Zoom out"
              >
                −
              </button>
              <button
                id="btnZoomReset"
                type="button"
                className="h-6 rounded-full border border-eco-border bg-eco-bg px-1.5 text-[9.5px] font-extrabold text-eco-ink hover:bg-eco-soil/50 tabular-nums"
                onClick={() => updateViewport({ zoom: 1, panX: 0, panY: 0 })}
                aria-label="Reset zoom"
              >
                {Math.round(viewport.zoom * 100)}%
              </button>
              <button
                id="btnZoomIn"
                type="button"
                className="flex h-6 w-6 items-center justify-center rounded-full border border-eco-border bg-eco-bg text-xs font-bold text-eco-ink hover:bg-eco-soil/50"
                onClick={() => updateViewport({ ...viewport, zoom: viewport.zoom + 0.25 })}
                aria-label="Zoom in"
              >
                +
              </button>
            </div>
          )}
          {bottomRightOverlay}
        </div>
      )}
    </div>
  );
}
