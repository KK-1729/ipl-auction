export type PlayerRole = 'Batsman' | 'Bowler' | 'All-Rounder' | 'Wicket-Keeper';

export type Player = {
  id: string;
  name: string;
  age: number;
  role: PlayerRole;
  nationality: string;
  stats: {
    matches?: number;
    runs?: number;
    average?: number;
    strikeRate?: number;
    hundreds?: number;
    fifties?: number;
    wickets?: number;
    economy?: number;
    bowlingAverage?: number;
    bestFigures?: string;
    catchesTaken?: number;
  };
  basePrice: number; // in lakhs (e.g. 200 = ₹2 Cr)
  imageInitials: string; // fallback initials for avatar
  poolIndex: number; // which pool this player belongs to
};

export type Team = {
  id: string;
  name: string;
  ownerName: string;
  logoUrl?: string;
  logoInitials: string;
  logoColor: string; // tailwind color class
  totalBudget: number; // in lakhs
  remainingBudget: number;
  players: Player[];
  isHost: boolean;
};

export type GameConfig = {
  id: string;
  auctionName: string;
  hostId: string;
  maxTeams: number;
  budgetPerTeam: number; // in lakhs (e.g. 9000 = ₹90 Cr)
  minPlayersPerTeam: number;
  bidIncrement: number; // in lakhs
  pools: AuctionPool[];
  status: 'waiting' | 'auction' | 'completed';
  createdAt: number;
};

export type AuctionPool = {
  id: string;
  name: string;
  role: PlayerRole;
  players: Player[];
};

export type BidEntry = {
  teamId: string;
  teamName: string;
  amount: number;
  timestamp: number;
};

export type TimerType = 'initial' | 'full';
// initial = 8s (waiting for second bidder to join)
// full = 20s (two active bidders, countdown per bid)

export type FlashText = 'ONCE!' | 'TWICE!' | 'THRICE!' | null;

export type AuctionStatus =
  | 'idle'        // player shown, no bids yet
  | 'one_bidder'  // one team has bid, 8s window for second
  | 'two_bidders' // two active bidders, 20s per bid
  | 'sold'        // sold to highest bidder
  | 'unsold'      // no bids, player unsold
  | 'pool_break'  // pool finished, host decides next pool
  | 'complete';   // all pools done

export type AuctionState = {
  currentPoolIndex: number;
  currentPlayerIndex: number;
  currentPlayer: Player | null;
  currentBid: number;
  activeBidders: string[];   // max 2 team IDs currently in bidding
  waitingBidders: string[];  // teams waiting to enter bidding
  lastBidTeamId: string | null;
  timerValue: number;        // seconds remaining
  timerType: TimerType;
  bidHistory: BidEntry[];
  soldPlayers: SoldEntry[];
  unsoldPlayers: Player[];
  status: AuctionStatus;
  flashText: FlashText;
  soldTo: Team | null;       // set when status = 'sold'
};

export type SoldEntry = {
  player: Player;
  teamId: string;
  teamName: string;
  finalBid: number;
};

// For Excel import
export type ExcelPlayerRow = {
  Name: string;
  Age: number;
  Role: string;
  Nationality?: string;
  Matches?: number;
  Runs?: number;
  Average?: number;
  'Strike Rate'?: number;
  '100s'?: number;
  '50s'?: number;
  Wickets?: number;
  Economy?: number;
  'Bowling Average'?: number;
  'Best Figures'?: string;
  'Base Price'?: number;
};
