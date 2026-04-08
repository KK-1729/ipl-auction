'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader,
  AlertDialogTitle, AlertDialogDescription, AlertDialogFooter,
  AlertDialogAction,
} from '@/components/ui/alert-dialog';
import { formatPrice, getRoleBadgeStyle, getPoolIcon } from '@/lib/mock-data';
import { getTeamId } from '@/lib/session';
import { toast } from 'sonner';
import type { FlashText } from '@/lib/types';

// ─── Timer constants ──────────────────────────────────────────────────────────

const INITIAL_TIMER = 8;
const FULL_TIMER = 20;
const IDLE_TIMER = 30;

// ─── Timer ring component ─────────────────────────────────────────────────────

function TimerRing({ value, max, danger }: { value: number; max: number; danger: boolean }) {
  const r = 36;
  const circ = 2 * Math.PI * r;
  const progress = max > 0 ? value / max : 0;
  const offset = circ * (1 - progress);

  return (
    <div className="relative w-24 h-24 flex items-center justify-center">
      <svg className="absolute inset-0 -rotate-90" viewBox="0 0 88 88">
        <circle cx="44" cy="44" r={r} fill="none" stroke="oklch(1 0 0 / 0.08)" strokeWidth="5" />
        <circle
          cx="44" cy="44" r={r} fill="none"
          stroke={danger ? 'oklch(0.577 0.245 27.325)' : 'oklch(0.84 0.17 87)'}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          className={`transition-all duration-500 ${danger ? 'timer-danger' : ''}`}
        />
      </svg>
      <div className={`text-center ${danger ? 'text-red-400' : 'text-white'}`}>
        <div className={`text-2xl font-bold leading-none ${danger ? 'timer-danger' : ''}`}>{value}</div>
        <div className="text-[10px] text-slate-500 mt-0.5">secs</div>
      </div>
    </div>
  );
}

// ─── Player Card (center) ─────────────────────────────────────────────────────

function PlayerCard({
  player, currentBid, auctionStatus, flashText, soldToTeam,
  timerValue, timerMax, activeBidderIds, teams,
}: {
  player: { name: string; imageInitials: string; role: string; nationality: string; age: number; basePrice: number; stats: Record<string, number | string | undefined> };
  currentBid: number;
  auctionStatus: string;
  flashText: FlashText;
  soldToTeam: { name: string; logoColor: string } | null;
  timerValue: number;
  timerMax: number;
  activeBidderIds: string[];
  teams: Array<{ _id: string; name: string; logoColor: string; logoInitials?: string }>;
}) {
  const danger = timerValue <= 3 && timerValue > 0 && auctionStatus === 'two_bidders';

  const lastBidTeamId = activeBidderIds[activeBidderIds.length - 1];
  const lastBidTeam = lastBidTeamId
    ? teams.find(t => t._id === lastBidTeamId)
    : null;

  return (
    <div className="flex flex-col items-center gap-3 w-full relative">
      {/* Flash overlay */}
      {flashText && (
        <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
          <div className="flash-text text-6xl font-black text-white drop-shadow-2xl"
            style={{
              WebkitTextStroke: '2px oklch(0.577 0.245 27.325)',
              textShadow: '0 0 40px oklch(0.577 0.245 27.325)',
            }}>
            {flashText}
          </div>
        </div>
      )}

      {/* SOLD overlay */}
      {auctionStatus === 'sold' && soldToTeam && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center pointer-events-none gap-3">
          <div className="sold-banner px-8 py-3 rounded-xl"
            style={{ background: 'oklch(0.55 0.2 145)', boxShadow: '0 0 60px oklch(0.55 0.2 145 / 0.6)' }}>
            <span className="text-4xl font-black text-white tracking-widest">SOLD!</span>
          </div>
          <div className="rounded-xl px-4 py-2 border border-white/20 bg-black/60 text-center">
            <p className="text-white font-bold">{soldToTeam.name}</p>
            <p className="text-[oklch(0.84_0.17_87)] font-black text-xl">{formatPrice(currentBid)}</p>
          </div>
        </div>
      )}

      {/* UNSOLD overlay */}
      {auctionStatus === 'unsold' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center pointer-events-none">
          <div className="sold-banner px-8 py-3 rounded-xl"
            style={{ background: 'oklch(0.5 0.15 35)', boxShadow: '0 0 60px oklch(0.5 0.15 35 / 0.6)' }}>
            <span className="text-4xl font-black text-white tracking-widest">UNSOLD</span>
          </div>
        </div>
      )}

      {/* Main card */}
      <div className={`w-full rounded-2xl p-5 border flex flex-col gap-4 relative overflow-hidden transition-all duration-300
        ${auctionStatus === 'sold' || auctionStatus === 'unsold' ? 'opacity-60' : ''}
        card-glow-gold`}
        style={{ background: 'linear-gradient(135deg, oklch(0.14 0.04 265), oklch(0.10 0.02 265))' }}>

        {/* Background shimmer */}
        <div className="absolute inset-0 opacity-[0.03]"
          style={{ background: 'repeating-linear-gradient(-45deg, oklch(0.84 0.17 87) 0px, oklch(0.84 0.17 87) 1px, transparent 1px, transparent 20px)' }} />

        {/* Player avatar + name */}
        <div className="flex items-center gap-4 relative">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold text-white flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, oklch(0.84 0.17 87 / 0.3), oklch(0.68 0.18 35 / 0.3))' }}>
            {player.imageInitials}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-bold text-white truncate">{player.name}</h2>
            <div className="flex items-center gap-2 mt-1">
              <Badge className={`text-xs border ${getRoleBadgeStyle(player.role)}`}>{player.role}</Badge>
              <span className="text-xs text-slate-500">{player.nationality} · Age {player.age}</span>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2">
          {player.stats.runs !== undefined && (
            <StatPill label="Runs" value={String(player.stats.runs)} />
          )}
          {player.stats.average !== undefined && (
            <StatPill label="Average" value={Number(player.stats.average).toFixed(1)} />
          )}
          {player.stats.strikeRate !== undefined && (
            <StatPill label="S/R" value={Number(player.stats.strikeRate).toFixed(1)} />
          )}
          {player.stats.wickets !== undefined && (
            <StatPill label="Wickets" value={String(player.stats.wickets)} />
          )}
          {player.stats.economy !== undefined && (
            <StatPill label="Economy" value={Number(player.stats.economy).toFixed(2)} />
          )}
          {player.stats.bowlingAverage !== undefined && (
            <StatPill label="Bowl Avg" value={Number(player.stats.bowlingAverage).toFixed(1)} />
          )}
          {player.stats.hundreds !== undefined && (
            <StatPill label="100s" value={String(player.stats.hundreds)} />
          )}
          {player.stats.fifties !== undefined && (
            <StatPill label="50s" value={String(player.stats.fifties)} />
          )}
          {player.stats.bestFigures !== undefined && (
            <StatPill label="Best" value={String(player.stats.bestFigures)} />
          )}
        </div>

        {/* Divider */}
        <div className="h-px bg-white/10" />

        {/* Bid section */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 mb-0.5">
              {auctionStatus === 'idle' ? 'Base Price' : 'Current Bid'}
            </p>
            <p className="text-3xl font-black"
              style={{ color: 'oklch(0.84 0.17 87)' }}>
              {formatPrice(currentBid)}
            </p>
            {lastBidTeam && auctionStatus !== 'idle' && (
              <p className="text-xs text-slate-400 mt-0.5">
                by <span className="text-white font-medium">{lastBidTeam.name}</span>
              </p>
            )}
          </div>

          <div className="flex flex-col items-center gap-1">
            {auctionStatus === 'one_bidder' || auctionStatus === 'two_bidders' ? (
              <TimerRing value={timerValue} max={timerMax} danger={danger} />
            ) : auctionStatus === 'idle' ? (
              <>
                <TimerRing value={timerValue} max={timerMax} danger={timerValue <= 5 && timerValue > 0} />
                <span className="text-[10px] text-slate-500 uppercase tracking-wider">Waiting for bids</span>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg p-2 text-center" style={{ background: 'oklch(1 0 0 / 0.04)', border: '1px solid oklch(1 0 0 / 0.06)' }}>
      <p className="text-white font-semibold text-sm leading-none">{value}</p>
      <p className="text-slate-500 text-[10px] mt-1">{label}</p>
    </div>
  );
}

// ─── Team Card ────────────────────────────────────────────────────────────────

function TeamCard({
  team, isMe, isBidding, isWaiting, canBid, currentBid, bidIncrement, onBid, minBudgetNeeded, totalBudget, playerCount, auctionStatus,
}: {
  team: { _id: string; name: string; ownerName: string; logoColor: string; remainingBudget: number; logoUrl?: string | null };
  isMe: boolean;
  isBidding: boolean;
  isWaiting: boolean;
  canBid: boolean;
  currentBid: number;
  bidIncrement: number;
  onBid: () => void;
  minBudgetNeeded: number;
  totalBudget: number;
  playerCount: number;
  auctionStatus: string;
}) {
  const budgetPct = totalBudget > 0 ? (team.remainingBudget / totalBudget) * 100 : 100;
  // First bid is at base price (currentBid); after that, each new bid adds increment.
  const nextBid = auctionStatus === 'idle' ? currentBid : currentBid + bidIncrement;
  const cantAfford = nextBid + minBudgetNeeded > team.remainingBudget;

  const initials = team.name.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase();

  let cardClass = 'team-card-normal';
  if (isBidding) cardClass = 'team-card-bidding';
  else if (isWaiting) cardClass = 'team-card-waiting';
  if (isMe && !isBidding && !isWaiting) cardClass += ' team-card-my-team';

  return (
    <div className={`rounded-2xl p-4 border flex flex-col gap-3 transition-all duration-300 ${cardClass}
      ${isBidding ? 'border-green-500/50' : isWaiting ? 'border-[oklch(0.84_0.17_87/0.4)]' : 'border-white/10'}`}>

      {/* Team identity */}
      <div className="flex items-center gap-2.5">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold text-white flex-shrink-0 overflow-hidden"
          style={{ background: team.logoColor }}>
          {team.logoUrl
            ? <img src={team.logoUrl} alt={team.name} className="w-full h-full object-cover" />
            : initials
          }
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1">
            <p className="font-semibold text-sm text-white truncate leading-none">{team.name}</p>
            {isMe && (
              <span className="text-[10px] px-1 py-0.5 rounded font-bold leading-none"
                style={{ background: 'oklch(0.84 0.17 87 / 0.2)', color: 'oklch(0.84 0.17 87)' }}>
                You
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">{team.ownerName}</p>
        </div>
        {isBidding && (
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse flex-shrink-0" />
        )}
        {isWaiting && (
          <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse flex-shrink-0" />
        )}
      </div>

      {/* Budget bar */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <span className="text-[11px] text-slate-500">Budget</span>
          <span className="text-xs font-bold text-white">{formatPrice(team.remainingBudget)}</span>
        </div>
        <Progress value={budgetPct} className="h-1.5 bg-white/10"
          style={{ ['--progress-color' as string]: budgetPct > 40 ? 'oklch(0.55 0.2 145)' : budgetPct > 20 ? 'oklch(0.84 0.17 87)' : 'oklch(0.577 0.245 27.325)' }} />
      </div>

      {/* Player count */}
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-slate-500">Players</span>
        <span className="text-white font-medium">{playerCount} bought</span>
      </div>

      {/* Bid button (only shown for my team) */}
      {isMe && (
        <BidButton
          isBidding={isBidding}
          isWaiting={isWaiting}
          canBid={canBid}
          cantAfford={cantAfford}
          nextBid={nextBid}
          onBid={onBid}
        />
      )}

      {/* Bidding status for other teams */}
      {!isMe && isBidding && (
        <div className="rounded-lg py-2 text-center text-xs font-semibold text-green-400"
          style={{ background: 'oklch(0.55 0.2 145 / 0.1)', border: '1px solid oklch(0.55 0.2 145 / 0.2)' }}>
          🏏 Bidding at {formatPrice(currentBid)}
        </div>
      )}
      {!isMe && isWaiting && (
        <div className="rounded-lg py-2 text-center text-xs font-semibold text-amber-400"
          style={{ background: 'oklch(0.84 0.17 87 / 0.08)', border: '1px solid oklch(0.84 0.17 87 / 0.2)' }}>
          ⏳ Waiting to enter
        </div>
      )}
    </div>
  );
}

function BidButton({ isBidding, isWaiting, canBid, cantAfford, nextBid, onBid }: {
  isBidding: boolean;
  isWaiting: boolean;
  canBid: boolean;
  cantAfford: boolean;
  nextBid: number;
  onBid: () => void;
}) {
  if (cantAfford) {
    return (
      <div className="rounded-lg py-2.5 text-center text-xs font-medium text-red-400 border border-red-500/20 bg-red-500/10">
        Not enough budget
      </div>
    );
  }
  if (isWaiting) {
    return (
      <div className="rounded-lg py-2.5 text-center text-xs font-semibold text-amber-400 border border-amber-500/30 bg-amber-500/10">
        ⏳ Waiting for a slot…
      </div>
    );
  }
  if (isBidding) {
    return (
      <button
        onClick={onBid}
        className="w-full rounded-lg py-2.5 text-sm font-bold text-white transition-all active:scale-95"
        style={{ background: 'linear-gradient(135deg, oklch(0.55 0.2 145), oklch(0.45 0.18 145))', boxShadow: '0 0 20px oklch(0.55 0.2 145 / 0.3)' }}>
        🏏 Bid {formatPrice(nextBid)}
      </button>
    );
  }
  if (!canBid) {
    return (
      <div className="rounded-lg py-2.5 text-center text-xs font-medium text-slate-500 border border-white/10 bg-white/5">
        Bidding full (2/2)
      </div>
    );
  }
  return (
    <button
      onClick={onBid}
      className="w-full rounded-lg py-2.5 text-sm font-bold text-[#0a0e1a] transition-all active:scale-95"
      style={{ background: 'linear-gradient(135deg, oklch(0.84 0.17 87), oklch(0.76 0.15 80))' }}>
      🏏 Bid {formatPrice(nextBid)}
    </button>
  );
}

// ─── Sold players sidebar ──────────────────────────────────────────────────────

function SoldList({ soldPlayers }: {
  soldPlayers: Array<{
    name: string;
    imageInitials: string;
    soldToTeam: { name: string; logoColor: string } | null;
    soldPrice?: number;
  }>;
}) {
  if (soldPlayers.length === 0) return (
    <div className="text-center py-6">
      <p className="text-slate-600 text-sm">No players sold yet</p>
    </div>
  );
  return (
    <div className="flex flex-col gap-1.5 overflow-y-auto max-h-[300px] scrollbar-thin pr-1">
      {[...soldPlayers].reverse().map((entry, i) => {
        const team = entry.soldToTeam;
        const initials = team?.name.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase() ?? '?';
        return (
          <div key={i} className="rounded-lg px-3 py-2 bg-white/[0.03] border border-white/8 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
              style={{ background: team?.logoColor ?? '#666' }}>
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-xs font-medium truncate">{entry.name}</p>
              <p className="text-slate-500 text-[10px]">{team?.name ?? 'Unknown'}</p>
            </div>
            <span className="text-[10px] font-bold" style={{ color: 'oklch(0.84 0.17 87)' }}>
              {entry.soldPrice ? formatPrice(entry.soldPrice) : '—'}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ─── Pool transition dialog ───────────────────────────────────────────────────

function PoolBreakDialog({ open, currentPoolIndex, poolCount, poolRoleMap, onContinue, isHost }: {
  open: boolean;
  currentPoolIndex: number;
  poolCount: number;
  poolRoleMap: Record<number, string>;
  onContinue: () => void;
  isHost: boolean;
}) {
  const nextPoolIndex = currentPoolIndex + 1;
  const nextPoolRole = poolRoleMap[nextPoolIndex] ?? 'Players';

  if (nextPoolIndex >= poolCount) return null;

  return (
    <AlertDialog open={open}>
      <AlertDialogContent className="border-white/10 bg-[oklch(0.12_0.028_265)] max-w-sm">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-white text-xl text-center">
            {getPoolIcon(poolRoleMap[currentPoolIndex] ?? '')} Pool Complete!
          </AlertDialogTitle>
          <AlertDialogDescription className="text-slate-400 text-center">
            {isHost
              ? `Ready to start Pool ${nextPoolIndex + 1}? All teams can take a break.`
              : `Waiting for host to start Pool ${nextPoolIndex + 1}…`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {isHost && (
          <AlertDialogFooter>
            <AlertDialogAction
              onClick={onContinue}
              className="w-full h-11 font-bold text-[#0a0e1a]"
              style={{ background: 'linear-gradient(135deg, oklch(0.84 0.17 87), oklch(0.76 0.15 80))' }}
            >
              Start Pool {nextPoolIndex + 1} →
            </AlertDialogAction>
          </AlertDialogFooter>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}

// ─── Unsold revisit dialog ────────────────────────────────────────────────────

function UnsoldDialog({ open, unsoldCount, onYes, onNo }: {
  open: boolean;
  unsoldCount: number;
  onYes: () => void;
  onNo: () => void;
}) {
  return (
    <AlertDialog open={open}>
      <AlertDialogContent className="border-white/10 bg-[oklch(0.12_0.028_265)] max-w-sm">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-white text-xl text-center">
            Auction Complete! 🏆
          </AlertDialogTitle>
          <AlertDialogDescription className="text-slate-400 text-center">
            {unsoldCount > 0
              ? `There are ${unsoldCount} unsold player${unsoldCount !== 1 ? 's' : ''}. Would you like to re-auction them?`
              : 'All players have been sold. Proceed to the final results!'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-col gap-2 sm:flex-col">
          {unsoldCount > 0 && (
            <AlertDialogAction
              onClick={onYes}
              className="w-full h-11 font-bold text-[#0a0e1a]"
              style={{ background: 'linear-gradient(135deg, oklch(0.84 0.17 87), oklch(0.76 0.15 80))' }}
            >
              Re-auction {unsoldCount} unsold player{unsoldCount !== 1 ? 's' : ''}
            </AlertDialogAction>
          )}
          <AlertDialogAction
            onClick={onNo}
            className="w-full h-11 border-white/15 bg-white/5 text-slate-300"
          >
            View Final Results →
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// ─── Main Auction Page ────────────────────────────────────────────────────────

export default function AuctionPage() {
  const router = useRouter();
  const params = useParams();
  const gameCode = (params.gameId as string).toUpperCase();

  const [myTeamId, setMyTeamId] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    setMyTeamId(getTeamId(gameCode));
  }, [gameCode]);

  // Client-side timer tick every 500ms
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(interval);
  }, []);

  // Queries
  const game = useQuery(api.games.getGameByCode, { gameCode });
  const teams = useQuery(
    api.teams.getTeams,
    game?._id ? { gameId: game._id } : 'skip'
  );
  const auctionState = useQuery(
    api.auction.getAuctionState,
    game?._id ? { gameId: game._id } : 'skip'
  );
  const soldPlayers = useQuery(
    api.auction.getSoldPlayers,
    game?._id ? { gameId: game._id } : 'skip'
  );
  const unsoldPlayers = useQuery(
    api.auction.getUnsoldPlayers,
    game?._id ? { gameId: game._id } : 'skip'
  );
  const poolRoleMapRaw = useQuery(
    api.auction.getPoolNames,
    game?._id ? { gameId: game._id } : 'skip'
  );

  const myTeamFromAuth = useQuery(
    api.teams.getMyTeam,
    game?._id ? { gameId: game._id } : 'skip'
  );

  // Mutations
  const placeBidMutation = useMutation(api.auction.placeBid);
  const startNextPoolMutation = useMutation(api.auction.startNextPool);
  const decideRevisitMutation = useMutation(api.auction.decideRevisitUnsold);

  // Derived values
  const myTeam = myTeamFromAuth ?? teams?.find(t => t._id === myTeamId) ?? null;
  const isHost = myTeam?.isHost ?? false;

  // Compute timer value from deadline
  const timerDeadline = auctionState?.timerDeadline;
  const timerType = auctionState?.timerType ?? 'idle';
  const timerMax = timerType === 'full' ? FULL_TIMER : timerType === 'initial' ? INITIAL_TIMER : IDLE_TIMER;
  const timerValue = timerDeadline
    ? Math.max(0, Math.ceil((timerDeadline - now) / 1000))
    : 0;

  const auctionStatus = auctionState?.auctionStatus ?? 'idle';
  const currentPlayer = auctionState?.currentPlayer ?? null;
  const soldToTeam = auctionState?.soldToTeam ?? null;
  const activeBidderIds = (auctionState?.activeBidderIds ?? []).map(id => String(id));
  const waitingBidderIds = (auctionState?.waitingBidderIds ?? []).map(id => String(id));
  const currentBid = auctionState?.currentBid ?? 0;
  const flashText = auctionState?.flashText as FlashText ?? null;

  const currentPoolIndex = game?.currentPoolIndex ?? 0;
  const poolCount = game?.poolCount ?? 1;
  const poolRoleMap: Record<number, string> = poolRoleMapRaw ?? {};

  // Pool break: game status is pool_break or auctionStatus is pool_break
  const showPoolBreak = game?.status === 'pool_break' || auctionStatus === 'pool_break';
  // Unsold dialog: game status is revisiting_unsold
  const showUnsoldDialog = game?.status === 'revisiting_unsold';

  // Redirect to results if game is completed
  useEffect(() => {
    if (game?.status === 'completed') {
      router.push(`/game/${gameCode}/results`);
    }
  }, [game?.status, gameCode, router]);

  async function handleBid() {
    if (!game?._id || !myTeam?._id) return;
    try {
      await placeBidMutation({
        gameId: game._id,
        teamId: myTeam._id,
      });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to place bid');
    }
  }

  async function handleStartNextPool() {
    if (!game?._id) return;
    try {
      await startNextPoolMutation({ gameId: game._id });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to start next pool');
    }
  }

  async function handleDecideRevisit(revisit: boolean) {
    if (!game?._id) return;
    try {
      await decideRevisitMutation({ gameId: game._id, revisit });
      if (!revisit) {
        router.push(`/game/${gameCode}/results`);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed');
    }
  }

  if (game === undefined || auctionState === undefined) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-slate-400">Loading auction...</p>
      </main>
    );
  }

  if (game === null) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-slate-400">Game not found</p>
      </main>
    );
  }

  // Budget constraint helper
  function minBudgetNeededForTeam(team: { remainingBudget: number; playerCount: number }) {
    const playersNeeded = Math.max(0, game!.minPlayersPerTeam - team.playerCount - 1);
    return playersNeeded * 50; // assume cheapest at 50L
  }

  const half = Math.ceil((teams?.length ?? 0) / 2);
  const leftTeams = teams?.slice(0, half) ?? [];
  const rightTeams = teams?.slice(half) ?? [];

  // Count players done in current pool (sold + unsold that were in that pool)
  const poolDone = soldPlayers?.filter(p => !auctionState?.isRevisitingUnsold && p.poolIndex === currentPoolIndex).length ?? 0;
  const unsoldDone = unsoldPlayers?.filter(p => !auctionState?.isRevisitingUnsold && p.poolIndex === currentPoolIndex).length ?? 0;
  const playersDone = poolDone + unsoldDone;

  // Total pool players (approximate from sold + active + pending)
  // We'll show sold count in current pool as progress
  const totalSoldThisPool = soldPlayers?.filter(p => p.poolIndex === currentPoolIndex).length ?? 0;

  const currentPoolRole = poolRoleMap[currentPoolIndex] ?? '';

  // My team details for bid logic
  const myTeamDetails = myTeam;
  const isMeBidding = myTeamDetails ? activeBidderIds.includes(String(myTeamDetails._id)) : false;
  const isMeWaiting = myTeamDetails ? waitingBidderIds.includes(String(myTeamDetails._id)) : false;
  const canBid =
    auctionStatus === 'idle' ? true :
    auctionStatus === 'one_bidder' ? !isMeBidding :
    auctionStatus === 'two_bidders' ? (!isMeBidding && !isMeWaiting) :
    false;

  return (
    <main className="min-h-screen flex flex-col relative overflow-hidden">
      {/* Background glows */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px]"
          style={{ background: 'radial-gradient(ellipse, oklch(0.84 0.17 87 / 0.03) 0%, transparent 70%)' }} />
      </div>

      {/* ── Header ────────────────────────────────────────────────────────────── */}
      <header className="relative z-10 border-b border-white/10 px-4 py-3"
        style={{ background: 'oklch(0.10 0.025 265 / 0.9)', backdropFilter: 'blur(10px)' }}>
        <div className="max-w-[1400px] mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🏏</span>
            <div>
              <h1 className="font-bold text-white text-base leading-tight">{game.auctionName}</h1>
              <p className="text-[11px] text-slate-500">Game: <span className="font-mono text-slate-400">{gameCode}</span></p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Pool indicator */}
            <div className="hidden sm:flex items-center gap-2">
              {Array.from({ length: poolCount }).map((_, i) => (
                <div key={i}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all
                    ${i === currentPoolIndex
                      ? 'text-[#0a0e1a]'
                      : i < currentPoolIndex
                        ? 'text-slate-400 bg-white/5'
                        : 'text-slate-600 bg-white/[0.03]'}`}
                  style={i === currentPoolIndex ? { background: 'linear-gradient(135deg, oklch(0.84 0.17 87), oklch(0.76 0.15 80))' } : {}}>
                  {getPoolIcon(poolRoleMap[i] ?? '')} Pool {i + 1}
                </div>
              ))}
            </div>

            <button onClick={() => router.push('/')}
              className="h-8 px-3 rounded-lg border border-white/10 bg-white/5 text-xs text-slate-400 hover:text-white transition-all">
              Exit
            </button>
          </div>
        </div>
      </header>

      {/* ── Main auction area ─────────────────────────────────────────────────── */}
      <div className="flex-1 relative z-10 max-w-[1400px] mx-auto w-full px-3 py-4 flex flex-col gap-4">

        {/* Pool progress bar */}
        <div>
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span>{getPoolIcon(currentPoolRole)} Pool {currentPoolIndex + 1}</span>
            <span>{totalSoldThisPool} players sold</span>
          </div>
          <Progress
            value={0}
            className="h-1.5 bg-white/10"
          />
        </div>

        {/* 3-column layout: Left teams | Player | Right teams */}
        <div className="flex gap-3 flex-1 items-start">

          {/* Left teams column */}
          <div className="flex flex-col gap-3 w-[220px] flex-shrink-0">
            {leftTeams.map(team => (
              <TeamCard
                key={String(team._id)}
                team={team}
                isMe={String(team._id) === String(myTeam?._id)}
                isBidding={activeBidderIds.includes(String(team._id))}
                isWaiting={waitingBidderIds.includes(String(team._id))}
                canBid={
                  String(team._id) === String(myTeam?._id)
                    ? canBid
                    : false
                }
                currentBid={currentBid}
                bidIncrement={game.bidIncrement}
                onBid={handleBid}
                minBudgetNeeded={minBudgetNeededForTeam(team)}
                totalBudget={game.budgetPerTeam}
                playerCount={team.playerCount}
                auctionStatus={auctionStatus}
              />
            ))}

            {/* My squad list */}
            {myTeam && (
              <div className="rounded-2xl p-4 border border-white/10 bg-[oklch(0.12_0.028_265)]">
                <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-3">
                  My Squad ({(soldPlayers ?? []).filter(p => String(p.soldToTeamId) === String(myTeam._id)).length})
                </p>
                <SoldList soldPlayers={(soldPlayers ?? []).filter(p => String(p.soldToTeamId) === String(myTeam._id))} />
              </div>
            )}
          </div>

          {/* Center: Player card */}
          <div className="flex-1 flex flex-col gap-3 min-w-0">
            {currentPlayer ? (
              <>
                <PlayerCard
                  player={currentPlayer}
                  currentBid={currentBid}
                  auctionStatus={auctionStatus}
                  flashText={flashText}
                  soldToTeam={soldToTeam}
                  timerValue={timerValue}
                  timerMax={timerMax}
                  activeBidderIds={activeBidderIds}
                  teams={(teams ?? []).map(t => ({ _id: String(t._id), name: t.name, logoColor: t.logoColor }))}
                />
              </>
            ) : auctionStatus === 'pool_break' || showPoolBreak ? (
              <div className="rounded-2xl p-12 border border-white/10 bg-white/[0.03] flex flex-col items-center justify-center gap-4 text-center">
                <div className="text-6xl">☕</div>
                <h2 className="text-2xl font-bold text-white">Pool Complete!</h2>
                <p className="text-slate-400">Take a break. Host will start the next pool shortly.</p>
              </div>
            ) : auctionStatus === 'complete' ? (
              <div className="rounded-2xl p-12 border border-white/10 bg-white/[0.03] flex flex-col items-center justify-center gap-4 text-center">
                <div className="text-6xl">🏆</div>
                <h2 className="text-2xl font-bold text-white">Auction Complete!</h2>
                <p className="text-slate-400">All players have been auctioned.</p>
              </div>
            ) : null}
          </div>

          {/* Right teams + sold list */}
          <div className="flex flex-col gap-3 w-[220px] flex-shrink-0">
            {rightTeams.map(team => (
              <TeamCard
                key={String(team._id)}
                team={team}
                isMe={String(team._id) === String(myTeam?._id)}
                isBidding={activeBidderIds.includes(String(team._id))}
                isWaiting={waitingBidderIds.includes(String(team._id))}
                canBid={
                  String(team._id) === String(myTeam?._id)
                    ? canBid
                    : false
                }
                currentBid={currentBid}
                bidIncrement={game.bidIncrement}
                onBid={handleBid}
                minBudgetNeeded={minBudgetNeededForTeam(team)}
                totalBudget={game.budgetPerTeam}
                playerCount={team.playerCount}
                auctionStatus={auctionStatus}
              />
            ))}

            {/* Sold list */}
            {(soldPlayers?.length ?? 0) > 0 && (
              <div className="rounded-2xl p-4 border border-white/10 bg-[oklch(0.12_0.028_265)]">
                <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-3">
                  Sold ({soldPlayers?.length ?? 0})
                </p>
                <SoldList soldPlayers={soldPlayers ?? []} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Dialogs ───────────────────────────────────────────────────────────── */}
      <PoolBreakDialog
        open={showPoolBreak}
        currentPoolIndex={currentPoolIndex}
        poolCount={poolCount}
        poolRoleMap={poolRoleMap}
        onContinue={handleStartNextPool}
        isHost={isHost}
      />
      <UnsoldDialog
        open={showUnsoldDialog && isHost}
        unsoldCount={unsoldPlayers?.length ?? 0}
        onYes={() => handleDecideRevisit(true)}
        onNo={() => handleDecideRevisit(false)}
      />
    </main>
  );
}
