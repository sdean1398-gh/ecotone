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
import { getMedalTier, scoreBoard } from './engine/scoring';
import { getTodayDateString } from './engine/rng';
import { useAudioFoley } from './hooks/useAudioFoley';
import { getDailySummary, recordDailyCompletion } from './utils/dailyStorage';
import { cName, curUnit, rName, tFact, tName } from './utils/labels';
import { copyTextToClipboard, formatShareCard } from './utils/shareCard';
import { CoachBanner } from './components/CoachBanner';
import { ContractsModal } from './components/ContractsModal';
import { EndMatchModal } from './components/EndMatchModal';
import { FieldGuideModal } from './components/FieldGuideModal';
import { HandTray } from './components/HandTray';
import { HexBoard } from './components/HexBoard';
import { HudPanel } from './components/HudPanel';
import { MarketRibbon } from './components/MarketRibbon';
import { PartnerStrip } from './components/PartnerStrip';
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
  const [coachHidden, setCoachHidden] = useState(false);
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
  const matureTimerRef = useRef<number | null>(null);
  const lockRippleTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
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

  const startMode = useCallback(
    (mode: GameMode) => {
      setTourActive(false);
      setEndModalOpen(false);
      setScoreModalOpen(false);
      setPopups([]);
      if (matureTimerRef.current) window.clearTimeout(matureTimerRef.current);
      if (lockRippleTimerRef.current) window.clearTimeout(lockRippleTimerRef.current);
      setJustMaturedKeys(new Set());
      setLockRippleKeys(new Set());
      setState((prev) =>
        createNewGame(mode, { kidsMode: prev.kidsMode, rivalDiff: prev.rivalDiff }),
      );
    },
    [],
  );

  const startSpotlightTour = useCallback(() => {
    setWelcomeOpen(false);
    setEndModalOpen(false);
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

      if (state.boardA.locks[k]) {
        sfx.lift();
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
    [sfx, showToast, state.boardA, state.kidsMode, state.over, state.scout, state.selected],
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
  }, [sfx, showToast, spawnPopups, state]);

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

  return (
    <div className="app-shell">
      <TopBar
        mode={state.mode}
        scout={state.scout}
        kidsMode={state.kidsMode}
        muted={sfx.muted}
        onModeChange={(m) => {
          sfx.lift();
          setResearchOpen(false);
          setContractsOpen(false);
          startMode(m);
        }}
        onToggleScout={() => {
          sfx.lift();
          setState((prev) => ({ ...prev, scout: !prev.scout }));
        }}
        onToggleKids={handleToggleKids}
        onOpenTutorial={startSpotlightTour}
        onOpenGuide={() => {
          sfx.lift();
          setGuideOpen(true);
        }}
        onToggleMute={sfx.toggleMute}
        showDaily
        showBasin
        dailyCompleted={dailySummary.completedToday}
        dailyStreak={dailySummary.currentStreak}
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

      <CoachBanner
        turn={state.turn}
        hidden={coachHidden}
        over={state.over}
        tutorialActive={state.tutorial.active}
        kidsMode={state.kidsMode}
        onHide={() => setCoachHidden(true)}
      />

      <HudPanel
        state={state}
        scoreA={scoreA}
        scoreB={scoreB}
        preview={preview}
        onOpenScoreCompare={() => setScoreModalOpen(true)}
        onGrantClick={handleGrantClick}
        onOpenResearch={() => {
          sfx.lift();
          setResearchOpen(true);
        }}
        onOpenContracts={() => {
          sfx.lift();
          setContractsOpen(true);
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
      />

      <TutorBanner
        tip={state.tutorTip}
        hidden={state.over || state.scout}
        kidsMode={state.kidsMode}
        onApply={handleApplyTutor}
      />

      <PartnerStrip
        mode={state.mode}
        ghost={state.partnerGhost}
        kidsMode={state.kidsMode}
        rivalDiff={state.rivalDiff}
        automaLog={state.automaLog}
        onCycleDiff={handleCycleDiff}
        onPivotBot={handlePivotBot}
      />

      <MarketRibbon state={state} onSelectMarketTile={handleSelectMarketTile} />

      <HandTray
        state={state}
        onSelectHand={handleSelectHand}
        onLiquidate={handleLiquidate}
        onTutor={handleTutor}
        onUndo={handleUndo}
        onCommit={handleCommit}
        onToggleAccelerate={handleToggleAccelerate}
        onReset={() => {
          sfx.lift();
          startMode(state.mode);
          showToast('Fresh landscape generated! Both teams start on this new mirrored map.');
        }}
      />

      {/* Toast confirmation banner */}
      {toast && (
        <div
          id="toast"
          role="status"
          className="pointer-events-none fixed bottom-24 left-1/2 z-[100] max-w-[90%] -translate-x-1/2 rounded-xl border border-[#DDD4C1]/30 bg-[#232B24] px-3.5 py-2 text-center text-[11.5px] font-semibold leading-snug text-[#FDFBF6] shadow-lg"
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
