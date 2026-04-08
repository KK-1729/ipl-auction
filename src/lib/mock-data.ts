import { Player, Team, GameConfig, AuctionPool, AuctionState } from './types';

// ─── Players ────────────────────────────────────────────────────────────────

export const MOCK_PLAYERS: Player[] = [
  // POOL 0 – Batsmen
  {
    id: 'p1', name: 'Rohit Sharma', age: 37, role: 'Batsman',
    nationality: 'India', poolIndex: 0, imageInitials: 'RS',
    basePrice: 200,
    stats: { matches: 243, runs: 10098, average: 30.3, strikeRate: 130.5, hundreds: 4, fifties: 80 },
  },
  {
    id: 'p2', name: 'Virat Kohli', age: 35, role: 'Batsman',
    nationality: 'India', poolIndex: 0, imageInitials: 'VK',
    basePrice: 200,
    stats: { matches: 237, runs: 7849, average: 38.48, strikeRate: 130.02, hundreds: 8, fifties: 52 },
  },
  {
    id: 'p3', name: 'KL Rahul', age: 32, role: 'Wicket-Keeper',
    nationality: 'India', poolIndex: 0, imageInitials: 'KL',
    basePrice: 150,
    stats: { matches: 132, runs: 4683, average: 46.01, strikeRate: 136.7, hundreds: 3, fifties: 36 },
  },
  {
    id: 'p4', name: 'David Warner', age: 37, role: 'Batsman',
    nationality: 'Australia', poolIndex: 0, imageInitials: 'DW',
    basePrice: 150,
    stats: { matches: 184, runs: 6565, average: 41.41, strikeRate: 139.96, hundreds: 4, fifties: 55 },
  },
  {
    id: 'p5', name: 'Shubman Gill', age: 24, role: 'Batsman',
    nationality: 'India', poolIndex: 0, imageInitials: 'SG',
    basePrice: 150,
    stats: { matches: 85, runs: 3165, average: 45.07, strikeRate: 140.07, hundreds: 5, fifties: 18 },
  },
  {
    id: 'p6', name: 'Quinton de Kock', age: 31, role: 'Wicket-Keeper',
    nationality: 'South Africa', poolIndex: 0, imageInitials: 'QD',
    basePrice: 100,
    stats: { matches: 107, runs: 3402, average: 34.71, strikeRate: 130.86, hundreds: 2, fifties: 22 },
  },
  {
    id: 'p7', name: 'Ishan Kishan', age: 26, role: 'Wicket-Keeper',
    nationality: 'India', poolIndex: 0, imageInitials: 'IK',
    basePrice: 100,
    stats: { matches: 105, runs: 2653, average: 29.48, strikeRate: 134.24, hundreds: 1, fifties: 14 },
  },
  {
    id: 'p8', name: 'Devdutt Padikkal', age: 24, role: 'Batsman',
    nationality: 'India', poolIndex: 0, imageInitials: 'DP',
    basePrice: 75,
    stats: { matches: 67, runs: 1869, average: 32.22, strikeRate: 128.4, hundreds: 2, fifties: 14 },
  },
  // POOL 1 – Bowlers
  {
    id: 'p9', name: 'Jasprit Bumrah', age: 30, role: 'Bowler',
    nationality: 'India', poolIndex: 1, imageInitials: 'JB',
    basePrice: 200,
    stats: { matches: 135, wickets: 170, economy: 7.39, bowlingAverage: 23.28, bestFigures: '5/10' },
  },
  {
    id: 'p10', name: 'Pat Cummins', age: 31, role: 'Bowler',
    nationality: 'Australia', poolIndex: 1, imageInitials: 'PC',
    basePrice: 200,
    stats: { matches: 113, wickets: 128, economy: 8.55, bowlingAverage: 28.41, bestFigures: '4/14' },
  },
  {
    id: 'p11', name: 'Rashid Khan', age: 26, role: 'Bowler',
    nationality: 'Afghanistan', poolIndex: 1, imageInitials: 'RK',
    basePrice: 200,
    stats: { matches: 118, wickets: 142, economy: 6.55, bowlingAverage: 20.52, bestFigures: '4/10' },
  },
  {
    id: 'p12', name: 'Yuzvendra Chahal', age: 33, role: 'Bowler',
    nationality: 'India', poolIndex: 1, imageInitials: 'YC',
    basePrice: 100,
    stats: { matches: 151, wickets: 187, economy: 7.61, bowlingAverage: 22.91, bestFigures: '5/40' },
  },
  {
    id: 'p13', name: 'Trent Boult', age: 35, role: 'Bowler',
    nationality: 'New Zealand', poolIndex: 1, imageInitials: 'TB',
    basePrice: 100,
    stats: { matches: 88, wickets: 103, economy: 7.97, bowlingAverage: 23.7, bestFigures: '4/18' },
  },
  {
    id: 'p14', name: 'Kagiso Rabada', age: 29, role: 'Bowler',
    nationality: 'South Africa', poolIndex: 1, imageInitials: 'KR',
    basePrice: 150,
    stats: { matches: 90, wickets: 116, economy: 8.14, bowlingAverage: 22.8, bestFigures: '4/17' },
  },
  // POOL 2 – All-Rounders
  {
    id: 'p15', name: 'Hardik Pandya', age: 30, role: 'All-Rounder',
    nationality: 'India', poolIndex: 2, imageInitials: 'HP',
    basePrice: 200,
    stats: { matches: 111, runs: 2276, average: 30.08, strikeRate: 145.95, wickets: 75, economy: 8.83, bestFigures: '3/8' },
  },
  {
    id: 'p16', name: 'Ben Stokes', age: 33, role: 'All-Rounder',
    nationality: 'England', poolIndex: 2, imageInitials: 'BS',
    basePrice: 200,
    stats: { matches: 43, runs: 920, average: 26.28, strikeRate: 131.43, wickets: 28, economy: 8.76, bestFigures: '3/15' },
  },
  {
    id: 'p17', name: 'Andre Russell', age: 36, role: 'All-Rounder',
    nationality: 'West Indies', poolIndex: 2, imageInitials: 'AR',
    basePrice: 150,
    stats: { matches: 113, runs: 2215, average: 29.14, strikeRate: 177.02, wickets: 95, economy: 9.28, bestFigures: '3/4' },
  },
  {
    id: 'p18', name: 'Axar Patel', age: 30, role: 'All-Rounder',
    nationality: 'India', poolIndex: 2, imageInitials: 'AP',
    basePrice: 100,
    stats: { matches: 140, runs: 1176, average: 22.62, strikeRate: 143.68, wickets: 141, economy: 7.44, bestFigures: '5/38' },
  },
  {
    id: 'p19', name: 'Ravindra Jadeja', age: 35, role: 'All-Rounder',
    nationality: 'India', poolIndex: 2, imageInitials: 'RJ',
    basePrice: 200,
    stats: { matches: 222, runs: 2692, average: 26.9, strikeRate: 127.9, wickets: 148, economy: 7.58, bestFigures: '5/16' },
  },
  {
    id: 'p20', name: 'Glenn Maxwell', age: 35, role: 'All-Rounder',
    nationality: 'Australia', poolIndex: 2, imageInitials: 'GM',
    basePrice: 150,
    stats: { matches: 139, runs: 2773, average: 24.54, strikeRate: 157.41, wickets: 17, economy: 8.34, bestFigures: '2/10' },
  },
];

// ─── Pools ───────────────────────────────────────────────────────────────────

export const MOCK_POOLS: AuctionPool[] = [
  {
    id: 'pool-0',
    name: 'Batsmen & WK',
    role: 'Batsman',
    players: MOCK_PLAYERS.filter(p => p.poolIndex === 0),
  },
  {
    id: 'pool-1',
    name: 'Bowlers',
    role: 'Bowler',
    players: MOCK_PLAYERS.filter(p => p.poolIndex === 1),
  },
  {
    id: 'pool-2',
    name: 'All-Rounders',
    role: 'All-Rounder',
    players: MOCK_PLAYERS.filter(p => p.poolIndex === 2),
  },
];

// ─── Teams ───────────────────────────────────────────────────────────────────

export const MOCK_TEAMS: Team[] = [
  {
    id: 'team-1',
    name: 'Mumbai Mavericks',
    ownerName: 'You',
    logoInitials: 'MM',
    logoColor: '#1D4ED8',
    totalBudget: 9000,
    remainingBudget: 9000,
    players: [],
    isHost: true,
  },
  {
    id: 'team-2',
    name: 'Delhi Dynamos',
    ownerName: 'Arjun',
    logoInitials: 'DD',
    logoColor: '#DC2626',
    totalBudget: 9000,
    remainingBudget: 9000,
    players: [],
    isHost: false,
  },
  {
    id: 'team-3',
    name: 'Chennai Kings',
    ownerName: 'Priya',
    logoInitials: 'CK',
    logoColor: '#D97706',
    totalBudget: 9000,
    remainingBudget: 9000,
    players: [],
    isHost: false,
  },
  {
    id: 'team-4',
    name: 'Kolkata Knights',
    ownerName: 'Rahul',
    logoInitials: 'KK',
    logoColor: '#7C3AED',
    totalBudget: 9000,
    remainingBudget: 9000,
    players: [],
    isHost: false,
  },
];

// ─── Game Config ─────────────────────────────────────────────────────────────

export const MOCK_GAME_CONFIG: GameConfig = {
  id: 'game-demo',
  auctionName: 'IPL 2025 Mega Auction',
  hostId: 'team-1',
  maxTeams: 4,
  budgetPerTeam: 9000,
  minPlayersPerTeam: 5,
  bidIncrement: 25,
  pools: MOCK_POOLS,
  status: 'auction',
  createdAt: Date.now(),
};

// ─── Initial Auction State ────────────────────────────────────────────────────

export function getInitialAuctionState(poolIndex = 0): AuctionState {
  const pool = MOCK_POOLS[poolIndex];
  // Shuffle player order within pool
  const shuffled = [...pool.players].sort(() => Math.random() - 0.5);
  const currentPlayer = shuffled[0] ?? null;
  return {
    currentPoolIndex: poolIndex,
    currentPlayerIndex: 0,
    currentPlayer,
    currentBid: currentPlayer?.basePrice ?? 0,
    activeBidders: [],
    waitingBidders: [],
    lastBidTeamId: null,
    timerValue: 8,
    timerType: 'initial',
    bidHistory: [],
    soldPlayers: [],
    unsoldPlayers: [],
    status: 'idle',
    flashText: null,
    soldTo: null,
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

export function formatPrice(lakhs: number): string {
  if (lakhs >= 100) {
    const crores = lakhs / 100;
    return `₹${crores % 1 === 0 ? crores : crores.toFixed(2)} Cr`;
  }
  return `₹${lakhs}L`;
}

export function getRoleColor(role: string): string {
  switch (role) {
    case 'Batsman': return 'text-blue-400';
    case 'Bowler': return 'text-green-400';
    case 'All-Rounder': return 'text-purple-400';
    case 'Wicket-Keeper': return 'text-amber-400';
    default: return 'text-slate-400';
  }
}

export function getRoleBadgeStyle(role: string): string {
  switch (role) {
    case 'Batsman': return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
    case 'Bowler': return 'bg-green-500/20 text-green-300 border-green-500/30';
    case 'All-Rounder': return 'bg-purple-500/20 text-purple-300 border-purple-500/30';
    case 'Wicket-Keeper': return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
    default: return 'bg-slate-500/20 text-slate-300 border-slate-500/30';
  }
}

export function getPoolIcon(role: string): string {
  switch (role) {
    case 'Batsman': return '🏏';
    case 'Bowler': return '⚡';
    case 'All-Rounder': return '⭐';
    case 'Wicket-Keeper': return '🧤';
    default: return '🏏';
  }
}
