import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DIFF_LABELS,
  PILLAR_NAME,
  RESEARCH_NODE_ORDER,
  RESEARCH_NODES,
  TILES,
  type ContractId,
  type GameMode,
  type GameState,
  type GrantDef,
  type HexKey,
  type MaturationPopup,
  type ResearchNodeId,
  type RivalDifficulty,
  type TeamId,
  type TileId,
  type ViewportState,
  type WindowGameSnapshot,
} from './contracts';
import { computePartnerGhost, computeTutorTip } from './engine/ai';
import { canSignContract, cloneContractsState, signContract } from './engine/contractsEngine';
import {
  computeStagedPreview,
  createNewGame,
  createTutorialGame,
  resolveTurn,
  stageResearchNode,
} from './engine/gameReducer';
import { isTileLegalForLock, legalHexesFor } from './engine/locks';
import { getMarketPrice } from './engine/market';
import { getMedalTier, scoreBoard } from './engine/scoring';
import { getTodayDateString } from './engine/rng';
import { useAudioFoley } from './hooks/useAudioFoley';
import { getDailySummary, recordDailyCompletion } from './utils/dailyStorage';
import { cName, curUnit, lLabel, rName, tFact, tName, tShort } from './utils/labels';
import { copyTextToClipboard, formatShareCard } from './utils/shareCard';
import { getCoachTipText } from './components/CoachBanner';
import { CommandDock, type DockTab } from './components/CommandDock';
import { ContractsModal } from './components/ContractsModal';
import { EndMatchModal } from './components/EndMatchModal';
import { FieldGuideModal } from './components/FieldGuideModal';
import { GrantsModal } from './components/GrantsModal';
import { HexBoard, type BoardBannerState } from './components/HexBoard';
import { HudPanel } from './components/HudPanel';
import { PillarGlyph } from './components/JournalOrnament';
import { MatchMenuDrawer } from './components/MatchMenuDrawer';
import { ResearchModal } from './components/ResearchModal';
import { ScoreCompareModal } from './components/ScoreCompareModal';
import { SpotlightTour } from './components/SpotlightTour';
import { TopBar } from './components/TopBar';
import { TutorialBanner } from './components/TutorialBanner';
import { TutorBanner } from './components/TutorBanner';
import { WelcomeModal } from './components/WelcomeModal';

function withUpdatedGhost(s: GameState, pivotIdx: number): GameState {
  const ghost = computePartnerGhost(s, pivotIdx);
  return {
    ...s,
    partnerGhost: ghost.partnerGhost,
    partnerCands: ghost.partnerCands,
    partnerPivot: ghost.partnerPivot,
  };
}

export default function App() {
  const sfx = useAudioFoley();

  const [state, setState] = useState<GameState>(() => createNewGame('site'));
  const [welcomeOpen, setWelcomeOpen] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [grantsOpen, setGrantsOpen] = useState(false);
  const [dockTab, setDockTab] = useState<DockTab>('hand');
  const [coachHidden, setCoachHidden] = useState(false);
  const [lastTurnFlash, setLastTurnFlash] = useState<string | null>(null);
  const [tourActive, setTourActive] = useState(false);
  const [tourIdx, setTourIdx] = useState(0);
  const [scoreModalOpen, setScoreModalOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [researchOpen, setResearchOpen] = useState(false);
  const [contractsOpen, setContractsOpen] = useState(false);
  const [endModalOpen, setEndModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [popups, setPopups] = useState<MaturationPopup[]>([]);
  const [justMaturedKeys, setJustMaturedKeys] = useState<ReadonlySet<HexKey>>(() => new Set());
  const [lockRippleKeys, setLockRippleKeys] = useState<ReadonlySet<HexKey>>(() => new Set());
  const [viewport, setViewport] = useState<ViewportState>({ zoom: 1, panX: 0, panY: 0 });
  const [dailySummary, setDailySummary] = useState(() => getDailySummary(getTodayDateString()));
  const toastTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const matureTimerRef = useRef<number | null>(null);
  const lockRippleTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const flashLastTurn = useCallback((msg: string) => {
    setLastTurnFlash(msg);
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setLastTurnFlash(null), 3600);
  }, []);

  const spawnPopups = useCallback((boardState: GameState, maturedKeys: HexKey[]) => {
    if (!maturedKeys.length) return;
    const now = Date.now();
    const added: MaturationPopup[] = maturedKeys.map((k, idx) => {
      const pt = boardState.boardA.grid[k];
      const vp = pt ? TILES[pt.tid].vp : 0;
      const bonus = pt && pt.resolvedLocks.length > 0 ? ' +LOCK!' : '';
      return {
        id: `${k}-${now}-${idx}`,
        k,
        text: `+${vp} VP${bonus}`,
        color: '#15803d',
      };
    });
    setPopups((prev) => [...prev, ...added]);
    window.setTimeout(() => {
      const ids = new Set(added.map((a) => a.id));
      setPopups((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 1500);
  }, []);

  const scoreA = useMemo(
    () =>
      scoreBoard(
        state.boardA,
        state.grantVpA,
        state.over,
        state.contracts?.bonusVpA ?? 0,
        state.contracts?.penaltyVpA ?? 0,
      ),
    [state],
  );
  const scoreB = useMemo(
    () =>
      scoreBoard(
        state.boardB,
        state.grantVpB,
        state.over,
        state.contracts?.bonusVpB ?? 0,
        state.contracts?.penaltyVpB ?? 0,
      ),
    [state],
  );
  const preview = useMemo(() => computeStagedPreview(state), [state]);

  // Expose read-only window.game snapshot for Playwright verification
  useEffect(() => {
    const snapshot: WindowGameSnapshot = Object.freeze({
      mode: state.mode,
      tier: state.tier,
      seed: state.seed,
      dailyDate: state.dailyDate,
      turn: state.turn,
      maxTurns: state.maxTurns,
      over: state.over,
      scout: state.scout,
      kidsMode: state.kidsMode,
      rivalDiff: state.rivalDiff,
      hexCount: state.boardA.hexes.length,
      creditsA: state.creditsA,
      creditsB: state.creditsB,
      scoreA: Object.freeze({ ...scoreA }),
      scoreB: Object.freeze({ ...scoreB }),
      primaryLockKey: state.primaryLockKey,
      locksCountA: Object.keys(state.boardA.locks).length,
      handCount: state.handYou.length,
      handTiles: state.handYou.map((h) => h.tid),
      marketSlots: Object.keys(state.market),
      grantsCount: state.grants.length,
      staged: state.staged ? Object.freeze({ ...state.staged }) : null,
      partnerGhost: state.partnerGhost ? Object.freeze({ ...state.partnerGhost }) : null,
      tutorTip: state.tutorTip ? Object.freeze({ ...state.tutorTip }) : null,
      tutorial: Object.freeze({ ...state.tutorial }),
      tourActive,
      tourIdx,
      builtResA: [...state.boardA.builtRes],
      research: state.research
        ? Object.freeze({
            doneA: RESEARCH_NODE_ORDER.filter((id) => state.research!.nodesA[id].completedTurn !== null),
            doneB: RESEARCH_NODE_ORDER.filter((id) => state.research!.nodesB[id].completedTurn !== null),
            stagedA: state.research.stagedA,
            exclusivityUntil: Object.freeze({ ...state.research.exclusivityUntil }),
            firstMover: Object.freeze({ ...state.research.firstMover }),
          })
        : null,
      contracts: state.contracts
        ? Object.freeze({
            activeA: state.contracts.activeA ? Object.freeze({ ...state.contracts.activeA }) : null,
            activeB: state.contracts.activeB ? Object.freeze({ ...state.contracts.activeB }) : null,
            available: [...state.contracts.available],
            freezeUntilA: state.contracts.freezeUntilA,
            bonusVpA: state.contracts.bonusVpA,
            penaltyVpA: state.contracts.penaltyVpA,
            historyA: [...state.contracts.historyA],
          })
        : null,
      viewport: Object.freeze({ ...viewport }),
      lastTurnSummary: state.lastTurnSummary,
    });
    window.game = snapshot;
  }, [scoreA, scoreB, state, tourActive, tourIdx, viewport]);

  const startMode = useCallback((mode: GameMode) => {
    setTourActive(false);
    setEndModalOpen(false);
    setScoreModalOpen(false);
    setGrantsOpen(false);
    setResearchOpen(false);
    setContractsOpen(false);
    setMenuOpen(false);
    setDockTab('hand');
    setLastTurnFlash(null);
    setPopups([]);
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    if (matureTimerRef.current) window.clearTimeout(matureTimerRef.current);
    if (lockRippleTimerRef.current) window.clearTimeout(lockRippleTimerRef.current);
    setJustMaturedKeys(new Set());
    setLockRippleKeys(new Set());
    setState((prev) =>
      createNewGame(mode, { kidsMode: prev.kidsMode, rivalDiff: prev.rivalDiff }),
    );
  }, []);

  const startSpotlightTour = useCallback(() => {
    setWelcomeOpen(false);
    setMenuOpen(false);
    setGrantsOpen(false);
    setEndModalOpen(false);
    setDockTab('hand');
    setLastTurnFlash(null);
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    if (matureTimerRef.current) window.clearTimeout(matureTimerRef.current);
    if (lockRippleTimerRef.current) window.clearTimeout(lockRippleTimerRef.current);
    setJustMaturedKeys(new Set());
    setLockRippleKeys(new Set());
    setState((prev) => createTutorialGame(1, prev.kidsMode, prev.rivalDiff));
    setTourActive(true);
    setTourIdx(0);
    sfx.lift();
  }, [sfx]);

  const handleToggleKids = useCallback(() => {
    setState((prev) => {
      const nextKids = !prev.kidsMode;
      showToast(nextKids ? 'Primary School Mode ON — simple words active!' : 'Standard Mode ON');
      return { ...prev, kidsMode: nextKids };
    });
    sfx.lift();
  }, [sfx, showToast]);

  const handleSetDiff = useCallback(
    (lvl: RivalDifficulty) => {
      setState((prev) => ({ ...prev, rivalDiff: lvl }));
      sfx.lift();
    },
    [sfx],
  );

  const handleCycleDiff = useCallback(() => {
    const order: RivalDifficulty[] = ['easy', 'med', 'hard'];
    setState((prev) => {
      const next = order[(order.indexOf(prev.rivalDiff) + 1) % 3];
      showToast(`Rival Difficulty set to ${DIFF_LABELS[next]}`);
      return { ...prev, rivalDiff: next };
    });
    sfx.lift();
  }, [sfx, showToast]);

  const handleHexClick = useCallback(
    (k: HexKey) => {
      if (state.over) return;
      if (state.scout) {
        setState((prev) => ({ ...prev, scout: false }));
        return;
      }

      if (state.selected) {
        const leg = legalHexesFor(state.boardA, state.selected.tid);
        if (!leg.includes(k)) {
          sfx.reject();
          showToast('Cannot place here — pick a green-highlighted hex!');
          return;
        }
        sfx.snap();
        setState((prev) => {
          if (!prev.selected) return prev;
          const nextStaged =
            prev.selected.source === 'HAND'
              ? { type: 'HAND' as const, idx: prev.selected.idx, tid: prev.selected.tid, k, cost: 0 as const }
              : {
                  type: 'BUY' as const,
                  tid: prev.selected.tid,
                  k,
                  cost: prev.selected.cost,
                  royaltyTo: prev.selected.royaltyTo,
                  royaltyAmount: prev.selected.royaltyAmount,
                };
          return withUpdatedGhost(
            { ...prev, staged: nextStaged, selected: null, focusedLockKey: null },
            0,
          );
        });
        return;
      }

      const lock = state.boardA.locks[k];
      if (lock) {
        sfx.lift();
        const focusing = state.focusedLockKey !== k;
        if (focusing) {
          const handHasMatch = state.handYou.some((h) => isTileLegalForLock(lock, h.tid));
          if (!handHasMatch) {
            const availCr =
              state.creditsA +
              1 -
              (state.research?.stagedA ? RESEARCH_NODES[state.research.stagedA].costPerTurn : 0);
            const shopHasAffordableMatch = (Object.keys(state.market) as TileId[]).some(
              (tid) => isTileLegalForLock(lock, tid) && getMarketPrice(state.market, tid) <= availCr,
            );
            if (shopHasAffordableMatch) {
              setDockTab('shop');
            }
          }
        }
        setState((prev) => ({
          ...prev,
          focusedLockKey: prev.focusedLockKey === k ? null : k,
        }));
      } else if (state.boardA.grid[k]) {
        const tid = state.boardA.grid[k].tid;
        const td = TILES[tid];
        showToast(`${tName(tid, state.kidsMode)} (${PILLAR_NAME[td.pillar]}): ${tFact(tid, state.kidsMode)}`);
      }
    },
    [
      sfx,
      showToast,
      state.boardA,
      state.creditsA,
      state.focusedLockKey,
      state.handYou,
      state.kidsMode,
      state.market,
      state.over,
      state.research,
      state.scout,
      state.selected,
    ],
  );

  const handleSelectHand = useCallback(
    (idx: number) => {
      if (state.over) return;
      const ht = state.handYou[idx];
      if (!ht) return;
      if (
        state.focusedLockKey &&
        state.boardA.locks[state.focusedLockKey] &&
        isTileLegalForLock(state.boardA.locks[state.focusedLockKey], ht.tid)
      ) {
        sfx.lock();
        setState((prev) =>
          withUpdatedGhost(
            {
              ...prev,
              staged: { type: 'HAND', idx, tid: ht.tid, k: prev.focusedLockKey!, cost: 0 },
              selected: null,
              focusedLockKey: null,
            },
            0,
          ),
        );
        return;
      }

      const isToggleOff = state.selected?.source === 'HAND' && state.selected.idx === idx;
      if (!isToggleOff) {
        showToast(`${tName(ht.tid, state.kidsMode)}: ${tFact(ht.tid, state.kidsMode)}`);
      }
      sfx.lift();
      setState((prev) => ({
        ...prev,
        selected: isToggleOff ? null : { source: 'HAND', idx, tid: ht.tid, cost: 0 },
      }));
    },
    [sfx, showToast, state.boardA.locks, state.focusedLockKey, state.handYou, state.kidsMode, state.over, state.selected],
  );

  const handleSelectMarketTile = useCallback(
    (tid: TileId, cost: number, royaltyTo?: TeamId, royaltyAmount?: number) => {
      if (state.over) return;
      if (
        state.focusedLockKey &&
        state.boardA.locks[state.focusedLockKey] &&
        isTileLegalForLock(state.boardA.locks[state.focusedLockKey], tid)
      ) {
        sfx.lock();
        setState((prev) =>
          withUpdatedGhost(
            {
              ...prev,
              staged: { type: 'BUY', tid, k: prev.focusedLockKey!, cost, royaltyTo, royaltyAmount },
              selected: null,
              focusedLockKey: null,
            },
            0,
          ),
        );
        return;
      }

      const isToggleOff = state.selected?.source === 'MKT' && state.selected.tid === tid;
      if (!isToggleOff) {
        showToast(
          `${tName(tid, state.kidsMode)} (${cost} ${curUnit(state.kidsMode)}): ${tFact(tid, state.kidsMode)}`,
        );
      }
      sfx.lift();
      setState((prev) => ({
        ...prev,
        selected: isToggleOff ? null : { source: 'MKT', tid, cost, royaltyTo, royaltyAmount },
      }));
    },
    [sfx, showToast, state.boardA.locks, state.focusedLockKey, state.kidsMode, state.over, state.selected],
  );

  const handleLiquidate = useCallback(() => {
    if (state.over || state.selected?.source !== 'HAND') return;
    const { idx, tid } = state.selected;
    sfx.snap();
    setState((prev) =>
      withUpdatedGhost(
        {
          ...prev,
          staged: { type: 'LIQ', idx, tid, cost: 0 },
          selected: null,
          focusedLockKey: null,
        },
        0,
      ),
    );
  }, [sfx, state.over, state.selected]);

  const handleUndo = useCallback(() => {
    if (!state.staged && !state.selected && !state.tutorTip) return;
    sfx.lift();
    setState((prev) =>
      withUpdatedGhost({ ...prev, staged: null, selected: null, focusedLockKey: null, tutorTip: null }, 0),
    );
  }, [sfx, state.selected, state.staged, state.tutorTip]);

  const handlePivotBot = useCallback(() => {
    if (state.over) return;
    sfx.lift();
    setState((prev) => withUpdatedGhost(prev, prev.partnerPivot + 1));
  }, [sfx, state.over]);

  const handleTutor = useCallback(() => {
    if (state.over || state.scout) return;
    const tip = computeTutorTip(state);
    if (!tip) {
      showToast('Tutor: No legal moves left—try selling a tile or ending the turn.');
      return;
    }
    sfx.lock();
    setState((prev) => ({ ...prev, tutorTip: tip }));
  }, [sfx, showToast, state]);

  const handleApplyTutor = useCallback(() => {
    if (!state.tutorTip || state.over) return;
    const tip = state.tutorTip;
    sfx.snap();
    setState((prev) =>
      withUpdatedGhost(
        {
          ...prev,
          staged:
            tip.type === 'BUY'
              ? {
                  type: 'BUY',
                  tid: tip.tid,
                  k: tip.k,
                  cost: tip.cost,
                  royaltyTo: tip.royaltyTo,
                  royaltyAmount: tip.royaltyAmount,
                }
              : { type: 'HAND', idx: tip.idx ?? 0, tid: tip.tid, k: tip.k, cost: 0 },
          selected: null,
          focusedLockKey: null,
          tutorTip: null,
        },
        0,
      ),
    );
  }, [sfx, state.over, state.tutorTip]);

  const handleCommit = useCallback(() => {
    if (state.over) return;
    if (!state.staged) {
      showToast('Pick a tile below and tap a hex on the board first!');
      sfx.reject();
      return;
    }
    const { state: next, events } = resolveTurn(state);
    setState(next);
    setDockTab('hand');
    if (next.lastTurnSummary) {
      flashLastTurn(next.lastTurnSummary);
    }

    if (events.maturedKeys.length > 0) {
      sfx.mature();
      spawnPopups(next, events.maturedKeys);
      setJustMaturedKeys(new Set(events.maturedKeys));
      if (matureTimerRef.current) window.clearTimeout(matureTimerRef.current);
      matureTimerRef.current = window.setTimeout(() => setJustMaturedKeys(new Set()), 400);

      const completedLockKeys = events.maturedKeys.filter(
        (k) => (next.boardA.grid[k]?.resolvedLocks.length ?? 0) > 0,
      );
      if (completedLockKeys.length > 0) {
        setLockRippleKeys(new Set(completedLockKeys));
        if (lockRippleTimerRef.current) window.clearTimeout(lockRippleTimerRef.current);
        lockRippleTimerRef.current = window.setTimeout(() => setLockRippleKeys(new Set()), 540);
      }
    } else {
      sfx.snap();
    }
    if (events.marketSpiked) sfx.spike();
    if (events.marketDropped) sfx.drop();
    if (events.gameEnded) {
      if (next.mode === 'daily' && next.dailyDate) {
        const finalSc = scoreBoard(next.boardA, next.grantVpA, true);
        const medal = getMedalTier('daily', finalSc.total);
        const updated = recordDailyCompletion(next.dailyDate, finalSc, medal);
        const entry = updated.completedDates[next.dailyDate];
        setDailySummary({
          completedToday: Boolean(entry),
          bestToday: entry ? entry.bestVP : null,
          currentStreak: updated.currentStreak,
          longestStreak: updated.longestStreak,
        });
      }
      sfx.win();
      setEndModalOpen(true);
    }
  }, [flashLastTurn, sfx, showToast, spawnPopups, state]);

  const shareCardText = useMemo(() => {
    if (!state.over) return undefined;
    const finalSc = scoreBoard(
      state.boardA,
      state.grantVpA,
      true,
      state.contracts?.bonusVpA ?? 0,
      state.contracts?.penaltyVpA ?? 0,
    );
    const medal = getMedalTier(state.mode, finalSc.total);
    return formatShareCard(state, finalSc, medal, dailySummary.currentStreak);
  }, [dailySummary.currentStreak, state]);

  const handleShareResult = useCallback(
    async ({ text }: { text: string }) => {
      const ok = await copyTextToClipboard(text);
      showToast(ok ? 'Score card copied to clipboard!' : 'Could not copy score card.');
    },
    [showToast],
  );

  const handleGrantClick = useCallback(
    (gr: GrantDef) => {
      showToast(`${gr.name} (+${gr.vp} VP, +${gr.cr} Cr): ${gr.desc}`);
    },
    [showToast],
  );

  const handleStageResearch = useCallback(
    (nodeId: ResearchNodeId | null) => {
      setState((prev) => {
        const next = stageResearchNode(prev, nodeId);
        if (nodeId) {
          const def = RESEARCH_NODES[nodeId];
          const label = prev.kidsMode ? rName(nodeId, true) : `${def.id} ${def.name}`;
          showToast(
            `${prev.kidsMode ? 'Picked' : 'Lab queued'}: ${label} (−${def.costPerTurn} ${curUnit(prev.kidsMode)} on ${prev.kidsMode ? 'Next Turn' : 'Lock In'})`,
          );
        } else {
          showToast(prev.kidsMode ? 'Science project canceled' : 'Lab step canceled');
        }
        return next;
      });
      sfx.lock();
    },
    [sfx, showToast],
  );

  const handleSignContract = useCallback(
    (contractId: ContractId) => {
      setState((prev) => {
        if (!prev.contracts) return prev;
        const check = canSignContract(prev.contracts, 'A', contractId, prev.turn);
        if (!check.ok) {
          showToast(check.reason ?? (prev.kidsMode ? "Can't take this mission yet" : 'Cannot sign contract'));
          return prev;
        }
        const contracts = cloneContractsState(prev.contracts);
        const upfront = signContract(contracts, 'A', contractId, prev.boardA, prev.turn);
        const next = withUpdatedGhost({ ...prev, contracts, creditsA: prev.creditsA + upfront }, prev.partnerPivot);
        showToast(
          `${prev.kidsMode ? 'Took mission' : 'Signed'} ${cName(contractId, prev.kidsMode)}! +${upfront} ${curUnit(prev.kidsMode)} ${prev.kidsMode ? 'received now' : 'upfront received'}.`,
        );
        return next;
      });
      sfx.lock();
    },
    [sfx, showToast],
  );

  const handleToggleAccelerate = useCallback(() => {
    setState((prev) => {
      if (!prev.staged || prev.staged.type === 'LIQ') return prev;
      const nextStaged = { ...prev.staged, accelerate: !prev.staged.accelerate };
      return withUpdatedGhost({ ...prev, staged: nextStaged }, prev.partnerPivot);
    });
    sfx.lift();
  }, [sfx]);

  // Derived floating corner overlays & contextual banner
  const doneResearchCount = state.research
    ? RESEARCH_NODE_ORDER.filter((id) => state.research!.nodesA[id].completedTurn !== null).length
    : 0;

  const siteCoachText =
    state.tier === 'site'
      ? getCoachTipText(state.turn, coachHidden, state.over, state.tutorial.active, state.kidsMode)
      : null;

  const topBanner: BoardBannerState | null = state.scout
    ? { text: 'RIVAL BOARD — Tap Scout to return', tone: 'scout' }
    : preview
      ? { text: preview.text, tone: 'preview' }
      : state.selected
        ? { text: `Tap a green hex to place ${tName(state.selected.tid, state.kidsMode)}`, tone: 'dark' }
        : state.focusedLockKey && state.boardA.locks[state.focusedLockKey]
          ? {
              text: `${lLabel(state.boardA.locks[state.focusedLockKey].lids[0], state.kidsMode)}: Tap a matching tile below`,
              tone: 'coach',
            }
          : lastTurnFlash
            ? { text: lastTurnFlash, tone: 'flash', onDismiss: () => setLastTurnFlash(null) }
            : siteCoachText
              ? { text: siteCoachText, tone: 'coach', onDismiss: () => setCoachHidden(true) }
              : null;

  const ghost = state.partnerGhost;
  const botShortLabel = ghost
    ? ghost.type === 'BUY'
      ? `Buy ${tShort(ghost.tid, state.kidsMode)} ${ghost.cost}`
      : tShort(ghost.tid, state.kidsMode)
    : 'Waiting';
  const botFullTitle = ghost
    ? `${state.kidsMode ? 'Robot Buddy' : 'Teammate Bot'} will ${ghost.type === 'BUY' ? `buy ${tShort(ghost.tid, state.kidsMode)} (${ghost.cost} ${curUnit(state.kidsMode)})` : `place ${tShort(ghost.tid, state.kidsMode)}`} — tap to pivot`
    : 'Bot waiting';

  const topLeftOverlay =
    state.tier !== 'site' ? (
      <button
        id="btnOpenGrants"
        type="button"
        onClick={() => {
          sfx.lift();
          setGrantsOpen(true);
        }}
        title={state.kidsMode ? 'View Bonus Goals' : 'View Public Grants'}
        className="token-btn inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[#DFB968] bg-eco-surface/95 px-2.5 py-1 text-[10.5px] font-extrabold text-[#5C3D0B] shadow-sm backdrop-blur-sm hover:bg-eco-techSoft"
      >
        <PillarGlyph kind="award" size={12} />
        <span>{`${state.kidsMode ? 'Goals' : 'Grants'} ${state.grants.length}`}</span>
      </button>
    ) : null;

  const topRightOverlay =
    state.tier === 'basin' && state.research && state.contracts ? (
      <>
        <button
          id="btnOpenResearch"
          type="button"
          onClick={() => {
            sfx.lift();
            setResearchOpen(true);
          }}
          title={state.kidsMode ? 'Open Team Science Lab' : 'Open Parallel Team Lab'}
          className="token-btn inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[#8FC0CB] bg-eco-hydroSoft/95 px-2 py-1 text-[10.5px] font-extrabold text-[#145360] shadow-sm backdrop-blur-sm hover:bg-[#D4E9EE]"
        >
          <PillarGlyph kind="flask" size={11} />
          <span>{`Lab ${doneResearchCount}/9`}</span>
          {state.research.stagedA && <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />}
        </button>
        <button
          id="btnOpenContracts"
          type="button"
          onClick={() => {
            sfx.lift();
            setContractsOpen(true);
          }}
          title={state.kidsMode ? 'Open Bonus Missions' : 'Open Strings-Attached Contracts'}
          className={`token-btn inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-1 text-[10.5px] font-extrabold shadow-sm backdrop-blur-sm ${
            state.contracts.activeA
              ? 'border-[#DFB968] bg-eco-techSoft/95 text-[#7A500D] hover:bg-[#F5E6C4]'
              : state.turn <= state.contracts.freezeUntilA
                ? 'border-[#D9A77A] bg-eco-hazardSoft/95 text-[#8A3B08]'
                : 'border-[#96C09A] bg-eco-bioSoft/95 text-eco-primary hover:bg-eco-meadow'
          }`}
        >
          <PillarGlyph kind="scroll" size={11} />
          <span>
            {state.contracts.activeA
              ? `${Math.max(0, state.contracts.activeA.deadlineTurn - state.turn + 1)}t left`
              : state.turn <= state.contracts.freezeUntilA
                ? `Pause ${state.contracts.freezeUntilA - state.turn + 1}t`
                : state.kidsMode
                  ? 'Missions'
                  : 'Contracts'}
          </span>
        </button>
      </>
    ) : null;

  const bottomLeftOverlay = (
    <div id="zonePartnerStrip">
      <button
        id="btnPivot"
        type="button"
        onClick={handlePivotBot}
        title={botFullTitle}
        className="token-btn inline-flex max-w-[152px] items-center gap-1 rounded-full border border-[#2563EB] bg-[#EDF4FC]/95 px-2.5 py-1 text-[10.5px] font-bold text-[#1D4ED8] shadow-sm backdrop-blur-sm hover:bg-[#DBEAFE]"
      >
        <PillarGlyph kind="bot" size={13} />
        <span id="partnerText" className="truncate">
          {botShortLabel}
        </span>
        <span className="shrink-0 text-[10px]">↻</span>
      </button>
    </div>
  );

  const bottomRightOverlay = (
    <button
      id="btnScout"
      type="button"
      onClick={() => {
        sfx.lift();
        setState((prev) => ({ ...prev, scout: !prev.scout }));
      }}
      title={state.scout ? 'Return to your board' : 'Peek at Rival Team board'}
      className={`token-btn inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-[10.5px] font-extrabold shadow-sm backdrop-blur-sm ${
        state.scout
          ? 'border-[#F3E7D3] bg-[#C2410C] text-[#FDFBF6]'
          : 'border-[#C9BFA9] bg-eco-surface/95 text-eco-ink hover:bg-eco-soil/60'
      }`}
    >
      <PillarGlyph kind="eye" size={12} />
      <span>{state.scout ? 'Back' : 'Scout'}</span>
    </button>
  );

  return (
    <div className="app-shell">
      <TopBar
        state={state}
        scoreA={scoreA}
        scoreB={scoreB}
        dailyCompleted={dailySummary.completedToday}
        onOpenMenu={() => {
          sfx.lift();
          setMenuOpen(true);
        }}
        onOpenScoreCompare={() => setScoreModalOpen(true)}
      />

      <HudPanel
        state={state}
        scoreA={scoreA}
        onOpenScoreCompare={() => setScoreModalOpen(true)}
      />

      <TutorialBanner
        tutorial={state.tutorial}
        kidsMode={state.kidsMode}
        onExit={() => {
          setCoachHidden(false);
          sfx.lift();
          startMode('site');
        }}
        onNext={() => {
          sfx.lift();
          if (state.tutorial.step < 3) {
            setState((prev) =>
              createTutorialGame((prev.tutorial.step + 1) as 2 | 3, prev.kidsMode, prev.rivalDiff),
            );
          } else {
            setCoachHidden(false);
            startMode('site');
            showToast('Tutorial Complete! Beat the Rival Team over 8 turns!');
          }
        }}
      />

      <HexBoard
        state={state}
        popups={popups}
        justMaturedKeys={justMaturedKeys}
        lockRippleKeys={lockRippleKeys}
        onHexClick={handleHexClick}
        onViewportChange={setViewport}
        enableZoomPan={state.tier === 'basin'}
        topLeftOverlay={topLeftOverlay}
        topRightOverlay={topRightOverlay}
        bottomLeftOverlay={bottomLeftOverlay}
        bottomRightOverlay={bottomRightOverlay}
        topBanner={topBanner}
        floatingTipOverlay={
          <TutorBanner
            tip={state.tutorTip}
            hidden={state.over || state.scout}
            kidsMode={state.kidsMode}
            onApply={handleApplyTutor}
            onDismiss={() => setState((prev) => ({ ...prev, tutorTip: null }))}
          />
        }
      />

      <CommandDock
        state={state}
        activeTab={dockTab}
        onTabChange={(tab) => {
          sfx.lift();
          setDockTab(tab);
        }}
        onSelectHand={handleSelectHand}
        onSelectMarketTile={handleSelectMarketTile}
        onLiquidate={handleLiquidate}
        onTutor={handleTutor}
        onUndo={handleUndo}
        onCommit={handleCommit}
        onToggleAccelerate={handleToggleAccelerate}
      />

      {/* Toast confirmation banner (anchored safely above CommandDock) */}
      {toast && (
        <div
          id="toast"
          role="status"
          className="pointer-events-none fixed bottom-[184px] left-1/2 z-[100] max-w-[90%] -translate-x-1/2 rounded-xl border border-[#DDD4C1]/30 bg-[#232B24]/95 px-3 py-1.5 text-center text-[11px] font-semibold leading-snug text-[#FDFBF6] shadow-lg"
        >
          {toast}
        </div>
      )}

      <SpotlightTour
        active={tourActive}
        stepIdx={tourIdx}
        kidsMode={state.kidsMode}
        onPrev={() => {
          sfx.lift();
          setTourIdx((i) => Math.max(0, i - 1));
        }}
        onNext={() => {
          sfx.lift();
          if (tourIdx < 5) {
            setTourIdx((i) => i + 1);
          } else {
            setTourActive(false);
            setState((prev) => createTutorialGame(1, prev.kidsMode, prev.rivalDiff));
          }
        }}
        onSkip={() => {
          sfx.lift();
          setTourActive(false);
          setState((prev) => createTutorialGame(1, prev.kidsMode, prev.rivalDiff));
        }}
      />

      <MatchMenuDrawer
        open={menuOpen}
        mode={state.mode}
        kidsMode={state.kidsMode}
        rivalDiff={state.rivalDiff}
        muted={sfx.muted}
        dailyCompleted={dailySummary.completedToday}
        dailyStreak={dailySummary.currentStreak}
        onModeChange={(m) => {
          sfx.lift();
          startMode(m);
        }}
        onToggleKids={handleToggleKids}
        onChangeDiff={handleSetDiff}
        onCycleDiff={handleCycleDiff}
        onToggleMute={sfx.toggleMute}
        onNewMatch={() => {
          sfx.lift();
          startMode(state.mode);
          showToast('Fresh landscape generated! Both teams start on this new mirrored map.');
        }}
        onOpenTutorial={startSpotlightTour}
        onOpenGuide={() => {
          sfx.lift();
          setGuideOpen(true);
        }}
        onClose={() => setMenuOpen(false)}
      />

      <GrantsModal
        open={grantsOpen}
        grants={state.grants}
        kidsMode={state.kidsMode}
        onGrantClick={handleGrantClick}
        onClose={() => setGrantsOpen(false)}
      />

      <WelcomeModal
        open={welcomeOpen}
        kidsMode={state.kidsMode}
        rivalDiff={state.rivalDiff}
        onToggleKids={handleToggleKids}
        onChangeDiff={handleSetDiff}
        onStartTutorial={startSpotlightTour}
        onSkipToSite={() => {
          setWelcomeOpen(false);
          setCoachHidden(false);
          sfx.lift();
          startMode('site');
        }}
        onPlayDaily={() => {
          setWelcomeOpen(false);
          setCoachHidden(false);
          sfx.lift();
          startMode('daily');
        }}
        onPlayBasin={() => {
          setWelcomeOpen(false);
          setCoachHidden(false);
          sfx.lift();
          startMode('basin');
        }}
      />

      <ScoreCompareModal open={scoreModalOpen} state={state} onClose={() => setScoreModalOpen(false)} />
      <FieldGuideModal open={guideOpen} kidsMode={state.kidsMode} onClose={() => setGuideOpen(false)} />
      <ResearchModal
        open={researchOpen}
        state={state}
        onStageNode={handleStageResearch}
        onClose={() => setResearchOpen(false)}
      />
      <ContractsModal
        open={contractsOpen}
        state={state}
        onSignContract={handleSignContract}
        onClose={() => setContractsOpen(false)}
      />
      <EndMatchModal
        open={endModalOpen}
        state={state}
        dailyStreak={dailySummary.currentStreak}
        shareCardText={shareCardText}
        onShareResult={handleShareResult}
        onRematch={() => startMode(state.mode)}
        onClose={() => setEndModalOpen(false)}
      />
    </div>
  );
}
