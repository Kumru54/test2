import { MatchConfig, MatchSnapshot, MatchState, PlayerId, PlayerStats } from '../types/scoreboard';

export const STORAGE_KEY_PREFIX = 'studio54_billiards_scoreboard_v2_';
export const ACTIVE_TABLE_KEY = 'studio54_active_table_id';

export function normalizeTableId(raw: string | null | undefined): string {
  const cleaned = (raw ?? 'MASA-1').trim().toUpperCase();
  if (/^[A-Z0-9_-]{1,24}$/.test(cleaned)) {
    return cleaned;
  }
  return 'MASA-1';
}

export function getSavedTableId(): string {
  try {
    return normalizeTableId(localStorage.getItem(ACTIVE_TABLE_KEY));
  } catch {
    return 'MASA-1';
  }
}

export function saveActiveTableId(tableId: string): void {
  try {
    localStorage.setItem(ACTIVE_TABLE_KEY, normalizeTableId(tableId));
  } catch {
    // Ignore storage errors
  }
}

// Showcase initial state matching the reference visual
export function createShowcaseState(tableId = 'MASA-1'): MatchState {
  const p1Innings = [
    0, 0, 5, 0, 0, 0, 2, 0, 0, 1, 0, 1,
    0, 0, 0, 0, 2, 0, 0, 1, 1, 0, 1, 0, 1, 0,
  ];

  const p2Innings = [
    0, 4, 0, 0, 2, 0, 0, 2, 2, 0, 2, 1,
    0, 1, 1, 1, 2, 1, 3, 3, 0, 1, 2, 0, 0, 2,
  ];

  return {
    tableId,
    config: {
      player1Name: 'CETIN BARTU',
      player2Name: 'EMRE KALE',
      clubPrefix: 'STUDIO',
      clubNumber: '54',
      clubSuffix: 'BİLARDO',
      targetScore: 40,
      equalizingInning: true,
      starter: 2,
      shotClockEnabled: false,
      shotClockSeconds: 40,
      decimalSeparator: ',',
    },
    activePlayer: 1,
    currentInning: 26,
    currentRun: 0,
    player1Innings: p1Innings,
    player2Innings: p2Innings,
    equalizingPendingFor: null,
    winner: null,
    player1TimeoutsUsed: 0,
    player2TimeoutsUsed: 0,
    history: [],
    soundEnabled: true,
    controlsHidden: false,
  };
}

export function createFreshMatchState(
  config: MatchConfig,
  tableId = 'MASA-1',
  soundEnabled = true,
  controlsHidden = false,
  configUpdatedAt?: number
): MatchState {
  return {
    tableId,
    config,
    configUpdatedAt,
    activePlayer: config.starter,
    currentInning: 1,
    currentRun: 0,
    player1Innings: [0],
    player2Innings: [0],
    equalizingPendingFor: null,
    winner: null,
    player1TimeoutsUsed: 0,
    player2TimeoutsUsed: 0,
    history: [],
    soundEnabled,
    controlsHidden,
  };
}

export function resetMatchWithDefaultNames(state: MatchState): MatchState {
  const nextConfig: MatchConfig = {
    ...state.config,
    player1Name: 'OYUNCU 1',
    player2Name: 'OYUNCU 2',
  };
  return {
    ...createFreshMatchState(
      nextConfig,
      state.tableId,
      state.soundEnabled,
      state.controlsHidden,
      state.configUpdatedAt
    ),
    lastResetNonce: state.lastResetNonce,
  };
}

export function toSnapshot(state: MatchState): MatchSnapshot {
  return {
    activePlayer: state.activePlayer,
    currentInning: state.currentInning,
    currentRun: state.currentRun,
    player1Innings: [...state.player1Innings],
    player2Innings: [...state.player2Innings],
    equalizingPendingFor: state.equalizingPendingFor,
    winner: state.winner,
    player1TimeoutsUsed: state.player1TimeoutsUsed,
    player2TimeoutsUsed: state.player2TimeoutsUsed,
  };
}

export function getInningsPlayedForPlayer(state: MatchState, player: PlayerId): number {
  const { currentInning, activePlayer, config } = state;
  if (player === activePlayer) {
    return currentInning;
  }
  if (player === config.starter) {
    return currentInning;
  }
  return Math.max(0, currentInning - 1);
}

export function computePlayerStats(state: MatchState, player: PlayerId): PlayerStats {
  const allInnings = player === 1 ? state.player1Innings : state.player2Innings;
  const activeInnings = allInnings.slice(0, state.currentInning);
  const score = activeInnings.reduce((sum, val) => sum + val, 0);
  const inningsPlayed = getInningsPlayedForPlayer(state, player);

  const sortedRuns = [...activeInnings].sort((a, b) => b - a);
  const hr1 = sortedRuns[0] ?? 0;
  const hr2 = sortedRuns[1] ?? 0;

  const rawAvg = inningsPlayed > 0 ? score / inningsPlayed : 0;
  const fixed = rawAvg.toFixed(3);
  const averageFormatted =
    state.config.decimalSeparator === ',' ? fixed.replace('.', ',') : fixed;

  return {
    score,
    hr1,
    hr2,
    inningsPlayed,
    averageFormatted,
  };
}

export function scorePoint(state: MatchState): MatchState {
  if (state.winner) return state;

  const snapshot = toSnapshot(state);
  const idx = state.currentInning - 1;
  const p1 = state.player1Innings.slice(0, state.currentInning);
  const p2 = state.player2Innings.slice(0, state.currentInning);
  while (p1.length < state.currentInning) p1.push(0);
  while (p2.length < state.currentInning) p2.push(0);

  if (state.activePlayer === 1) {
    p1[idx] = (p1[idx] ?? 0) + 1;
  } else {
    p2[idx] = (p2[idx] ?? 0) + 1;
  }

  const newRun = state.currentRun + 1;
  const newScore = (state.activePlayer === 1 ? p1 : p2).reduce((a, b) => a + b, 0);
  const target = state.config.targetScore;

  let winner: PlayerId | 'DRAW' | null = state.winner;
  let equalizingPendingFor = state.equalizingPendingFor;

  if (target !== null && newScore >= target) {
    if (state.equalizingPendingFor === state.activePlayer) {
      winner = 'DRAW';
      equalizingPendingFor = null;
    } else if (
      state.config.equalizingInning &&
      state.activePlayer === state.config.starter
    ) {
      winner = null;
      equalizingPendingFor = state.activePlayer === 1 ? 2 : 1;
    } else {
      winner = state.activePlayer;
    }
  }

  return {
    ...state,
    currentRun: newRun,
    player1Innings: p1,
    player2Innings: p2,
    equalizingPendingFor,
    winner,
    history: [...state.history.slice(-99), snapshot],
  };
}

export function subtractActivePoint(state: MatchState): MatchState {
  const idx = state.currentInning - 1;
  const p1 = [...state.player1Innings];
  const p2 = [...state.player2Innings];
  const currentArr = state.activePlayer === 1 ? p1 : p2;

  if ((currentArr[idx] ?? 0) <= 0) {
    return state;
  }

  const snapshot = toSnapshot(state);
  currentArr[idx] = currentArr[idx] - 1;

  return {
    ...state,
    currentRun: Math.max(0, state.currentRun - 1),
    player1Innings: p1,
    player2Innings: p2,
    winner: null,
    equalizingPendingFor: null,
    history: [...state.history.slice(-99), snapshot],
  };
}

export function endTurn(state: MatchState): MatchState {
  if (state.winner) return state;

  const snapshot = toSnapshot(state);
  const p1 = state.player1Innings.slice(0, state.currentInning);
  const p2 = state.player2Innings.slice(0, state.currentInning);
  while (p1.length < state.currentInning) p1.push(0);
  while (p2.length < state.currentInning) p2.push(0);

  const p1Score = p1.reduce((a, b) => a + b, 0);
  const p2Score = p2.reduce((a, b) => a + b, 0);
  const target = state.config.targetScore;

  if (state.equalizingPendingFor === state.activePlayer) {
    let winner: PlayerId | 'DRAW' = state.activePlayer === 1 ? 2 : 1;
    if (p1Score === p2Score) {
      winner = 'DRAW';
    } else if (target !== null && p1Score >= target && p2Score >= target) {
      winner = 'DRAW';
    }
    return {
      ...state,
      currentRun: 0,
      player1Innings: p1,
      player2Innings: p2,
      equalizingPendingFor: null,
      winner,
      history: [...state.history.slice(-99), snapshot],
    };
  }

  let equalizingPendingFor = state.equalizingPendingFor;
  if (
    target !== null &&
    state.activePlayer === state.config.starter &&
    ((state.activePlayer === 1 && p1Score >= target) ||
      (state.activePlayer === 2 && p2Score >= target))
  ) {
    if (state.config.equalizingInning) {
      equalizingPendingFor = state.activePlayer === 1 ? 2 : 1;
    } else {
      return {
        ...state,
        currentRun: 0,
        player1Innings: p1,
        player2Innings: p2,
        winner: state.activePlayer,
        history: [...state.history.slice(-99), snapshot],
      };
    }
  }

  const nextPlayer: PlayerId = state.activePlayer === 1 ? 2 : 1;
  const isNewInning = nextPlayer === state.config.starter;
  const nextInning = isNewInning ? state.currentInning + 1 : state.currentInning;

  while (p1.length < nextInning) p1.push(0);
  while (p2.length < nextInning) p2.push(0);

  return {
    ...state,
    activePlayer: nextPlayer,
    currentInning: nextInning,
    currentRun: 0,
    player1Innings: p1,
    player2Innings: p2,
    equalizingPendingFor,
    history: [...state.history.slice(-99), snapshot],
  };
}

export function stepInningBackward(state: MatchState): MatchState {
  if (state.currentInning <= 1) return state;
  const snapshot = toSnapshot(state);
  return {
    ...state,
    currentInning: state.currentInning - 1,
    currentRun: 0,
    winner: null,
    equalizingPendingFor: null,
    history: [...state.history.slice(-99), snapshot],
  };
}

export function stepInningForward(state: MatchState): MatchState {
  const snapshot = toSnapshot(state);
  const nextInning = state.currentInning + 1;
  const p1 = [...state.player1Innings];
  const p2 = [...state.player2Innings];
  while (p1.length < nextInning) p1.push(0);
  while (p2.length < nextInning) p2.push(0);

  return {
    ...state,
    currentInning: nextInning,
    currentRun: 0,
    player1Innings: p1,
    player2Innings: p2,
    winner: null,
    history: [...state.history.slice(-99), snapshot],
  };
}

export function undoOneTurn(state: MatchState): MatchState {
  if (state.history.length > 0) {
    // Look backwards for the most recent turn/inning change
    for (let i = state.history.length - 1; i >= 0; i--) {
      const snap = state.history[i];
      if (
        snap.activePlayer !== state.activePlayer ||
        snap.currentInning !== state.currentInning
      ) {
        return {
          ...state,
          ...snap,
          history: state.history.slice(0, i),
        };
      }
    }
    // Fallback to single-step undo if all snapshots are within current turn
    const previous = state.history[state.history.length - 1];
    return {
      ...state,
      ...previous,
      history: state.history.slice(0, -1),
    };
  }

  return stepInningBackward(state);
}

export function undoLastAction(state: MatchState): MatchState {
  if (state.history.length === 0) return state;
  const previous = state.history[state.history.length - 1];
  return {
    ...state,
    ...previous,
    history: state.history.slice(0, -1),
  };
}

export function loadMatchState(tableId = 'MASA-1'): MatchState {
  const safeId = normalizeTableId(tableId);
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${safeId}`);
    if (!raw) {
      return safeId === 'MASA-1'
        ? createShowcaseState(safeId)
        : createFreshMatchState(createShowcaseState(safeId).config, safeId);
    }
    const parsed = JSON.parse(raw) as MatchState;
    if (!parsed || !parsed.config || !Array.isArray(parsed.player1Innings)) {
      return createShowcaseState(safeId);
    }
    return { ...parsed, tableId: safeId };
  } catch {
    return createShowcaseState(safeId);
  }
}

export function saveMatchState(state: MatchState): void {
  try {
    localStorage.setItem(
      `${STORAGE_KEY_PREFIX}${normalizeTableId(state.tableId)}`,
      JSON.stringify(state)
    );
  } catch {
    // Ignore storage quota errors
  }
}
