export type PlayerId = 1 | 2;

export interface MatchConfig {
  player1Name: string;
  player2Name: string;
  clubPrefix: string;
  clubNumber: string;
  clubSuffix: string;
  targetScore: number | null;
  equalizingInning: boolean;
  starter: PlayerId;
  shotClockEnabled: boolean;
  shotClockSeconds: number;
  decimalSeparator: ',' | '.';
}

export interface MatchSnapshot {
  activePlayer: PlayerId;
  currentInning: number;
  currentRun: number;
  player1Innings: number[];
  player2Innings: number[];
  equalizingPendingFor: PlayerId | null;
  winner: PlayerId | 'DRAW' | null;
  player1TimeoutsUsed: number;
  player2TimeoutsUsed: number;
}

export interface MatchState extends MatchSnapshot {
  tableId: string;
  config: MatchConfig;
  configUpdatedAt?: number;
  lastResetNonce?: number;
  history: MatchSnapshot[];
  soundEnabled: boolean;
  controlsHidden: boolean;
}

export interface PlayerStats {
  score: number;
  hr1: number;
  hr2: number;
  inningsPlayed: number;
  averageFormatted: string;
}

export interface FirestoreTableDoc extends MatchConfig {
  tableId: string;
  ownerUid: string;
  updatedBy: string;
  resetNonce: number;
  createdAtMs: number;
  updatedAtMs: number;
}

