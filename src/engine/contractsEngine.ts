import {
  CONTRACT_IDS,
  CONTRACTS_V2,
  type ActiveContract,
  type BoardState,
  type ContractId,
  type ContractsState,
  type ResearchState,
  type TeamId,
} from '../contracts';
import type { SeededRng } from './rng';
import { hasCompletedRow3Node } from './research';
import { countUnbufferedHazards, largestBiotaCluster, scoreBoard } from './scoring';

export function initContractsState(rng: SeededRng): ContractsState {
  const pool = [...CONTRACT_IDS];
  rng.shuffle(pool);
  return {
    available: pool,
    activeA: null,
    activeB: null,
    freezeUntilA: 0,
    freezeUntilB: 0,
    historyA: [],
    historyB: [],
    bonusVpA: 0,
    penaltyVpA: 0,
    bonusVpB: 0,
    penaltyVpB: 0,
  };
}

export function cloneContractsState(c: ContractsState): ContractsState {
  return {
    available: [...c.available],
    activeA: c.activeA ? { ...c.activeA } : null,
    activeB: c.activeB ? { ...c.activeB } : null,
    freezeUntilA: c.freezeUntilA,
    freezeUntilB: c.freezeUntilB,
    historyA: c.historyA.map((h) => ({ ...h })),
    historyB: c.historyB.map((h) => ({ ...h })),
    bonusVpA: c.bonusVpA,
    penaltyVpA: c.penaltyVpA,
    bonusVpB: c.bonusVpB,
    penaltyVpB: c.penaltyVpB,
  };
}

export function countMaturedL12Locks(board: BoardState): number {
  let count = 0;
  for (const pt of Object.values(board.grid)) {
    if (pt.remaining === 0 && (pt.resolvedLocks.includes('L1') || pt.resolvedLocks.includes('L2'))) {
      count += 1;
    }
  }
  return count;
}

export function canSignContract(
  contracts: ContractsState,
  team: TeamId,
  contractId: ContractId,
  currentTurn: number,
): { ok: boolean; reason?: string } {
  if (!contracts.available.includes(contractId)) return { ok: false, reason: 'Already taken' };
  const active = team === 'A' ? contracts.activeA : contracts.activeB;
  if (active) return { ok: false, reason: 'Already have an active contract' };
  const freezeUntil = team === 'A' ? contracts.freezeUntilA : contracts.freezeUntilB;
  if (currentTurn <= freezeUntil) {
    return { ok: false, reason: `Grant Freeze until Turn ${freezeUntil + 1}` };
  }
  return { ok: true };
}

export function signContract(
  contracts: ContractsState,
  team: TeamId,
  contractId: ContractId,
  board: BoardState,
  currentTurn: number,
): number {
  const def = CONTRACTS_V2[contractId];
  contracts.available = contracts.available.filter((id) => id !== contractId);
  const active: ActiveContract = {
    id: contractId,
    signedTurn: currentTurn,
    deadlineTurn: currentTurn + def.deadlineTurns,
    baselineL12Count: countMaturedL12Locks(board),
    upfrontPaid: true,
  };
  if (team === 'A') contracts.activeA = active;
  else contracts.activeB = active;
  return def.upfrontCr;
}

export function evaluateContractProgress(
  active: ActiveContract,
  board: BoardState,
  research: ResearchState | null,
  team: TeamId,
): { met: boolean; progressText: string } {
  const id = active.id;
  if (id === 'SG-01') {
    const total = countMaturedL12Locks(board);
    const added = total - active.baselineL12Count;
    return { met: total >= 2 && added >= 1, progressText: `${total}/2 L1/L2 (${added}/1 new)` };
  }
  if (id === 'SG-02') {
    const left = Object.values(board.grid).filter((p) => p.tid === 'HAZ-02').length;
    return { met: left === 0, progressText: `${left} Blight left` };
  }
  if (id === 'SG-03') {
    const done = Object.values(board.grid).some(
      (p) =>
        p.remaining === 0 &&
        (p.tid === 'SCA-T2' || p.tid === 'RES-T2') &&
        p.resolvedLocks.length > 0,
    );
    return { met: done, progressText: done ? '1/1 Locked Corridor' : '0/1 Locked Corridor' };
  }
  if (id === 'SG-04') {
    const done = hasCompletedRow3Node(research, team);
    return { met: done, progressText: done ? 'Row 3 done' : '0/1 Row 3 Node' };
  }
  if (id === 'SG-05') {
    const unbuf = countUnbufferedHazards(board);
    return { met: unbuf === 0, progressText: `${unbuf} unbuffered Factory` };
  }
  if (id === 'SG-06') {
    const cluster = largestBiotaCluster(board);
    const sc = scoreBoard(board, 0, false);
    const minP = Math.min(sc.sH, sc.sB, sc.sT);
    return {
      met: cluster >= 6 && minP >= 10,
      progressText: `Bio ${cluster}/6 · Min ${minP}/10`,
    };
  }
  return { met: false, progressText: '' };
}

export function resolveContractsStep(
  contracts: ContractsState,
  boardA: BoardState,
  boardB: BoardState,
  research: ResearchState | null,
  currentTurn: number,
  isFinalCycle = false,
): string[] {
  const notesA: string[] = [];

  const checkOne = (team: TeamId, board: BoardState) => {
    const active = team === 'A' ? contracts.activeA : contracts.activeB;
    if (!active) return;
    const def = CONTRACTS_V2[active.id];
    const { met } = evaluateContractProgress(active, board, research, team);

    if (met) {
      if (team === 'A') {
        contracts.bonusVpA += def.passVP;
        contracts.historyA.push({ id: active.id, turn: currentTurn, passed: true, vpDelta: def.passVP });
        contracts.activeA = null;
        notesA.push(`Contract +${def.passVP} VP!`);
      } else {
        contracts.bonusVpB += def.passVP;
        contracts.historyB.push({ id: active.id, turn: currentTurn, passed: true, vpDelta: def.passVP });
        contracts.activeB = null;
      }
      return;
    }

    if (isFinalCycle || currentTurn >= active.deadlineTurn) {
      if (team === 'A') {
        contracts.penaltyVpA += def.failVP;
        contracts.freezeUntilA = currentTurn + 2; // 2-Turn Grant Freeze
        contracts.historyA.push({ id: active.id, turn: currentTurn, passed: false, vpDelta: -def.failVP });
        contracts.activeA = null;
        notesA.push(`Contract Failed (−${def.failVP} VP)`);
      } else {
        contracts.penaltyVpB += def.failVP;
        contracts.freezeUntilB = currentTurn + 2;
        contracts.historyB.push({ id: active.id, turn: currentTurn, passed: false, vpDelta: -def.failVP });
        contracts.activeB = null;
      }
    }
  };

  checkOne('A', boardA);
  checkOne('B', boardB);
  return notesA;
}
