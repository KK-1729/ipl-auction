'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';
import { formatPrice } from '@/lib/mock-data';
import { getTeamId } from '@/lib/session';

export default function LobbyPage() {
  const router = useRouter();
  const params = useParams();
  const gameCode = (params.gameId as string).toUpperCase();

  const [myTeamId, setMyTeamId] = useState<string | null>(null);

  useEffect(() => {
    const tid = getTeamId(gameCode);
    setMyTeamId(tid);
  }, [gameCode]);

  const game = useQuery(api.games.getGameByCode, { gameCode });
  const teams = useQuery(
    api.teams.getTeams,
    game?._id ? { gameId: game._id } : 'skip'
  );

  const myTeam = useQuery(
    api.teams.getMyTeam,
    game?._id ? { gameId: game._id } : 'skip'
  );

  const startAuctionMutation = useMutation(api.auction.startAuction);
  const [starting, setStarting] = useState(false);

  const isHost = myTeam?.isHost ?? false;
  const allJoined = (teams?.length ?? 0) >= (game?.maxTeams ?? 0);

  // Redirect to game page if auction has started
  useEffect(() => {
    if (game?.status === 'auction') {
      router.push(`/game/${gameCode}`);
    }
  }, [game?.status, gameCode, router]);

  function copyLink() {
    navigator.clipboard.writeText(`${window.location.origin}/join/${gameCode}`);
    toast.success('Invite link copied!');
  }

  async function handleStartAuction() {
    if (!game?._id) return;
    setStarting(true);
    try {
      await startAuctionMutation({ gameId: game._id });
      router.push(`/game/${gameCode}`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to start auction');
      setStarting(false);
    }
  }

  if (game === undefined) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-slate-400">Loading...</p>
      </main>
    );
  }

  if (game === null) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-slate-400">Game not found: {gameCode}</p>
      </main>
    );
  }

  const poolIcons = ['🏏', '⚡', '⭐', '🧤'];
  const poolColors = [
    'border-blue-500/30 bg-blue-500/10 text-blue-300',
    'border-green-500/30 bg-green-500/10 text-green-300',
    'border-purple-500/30 bg-purple-500/10 text-purple-300',
    'border-amber-500/30 bg-amber-500/10 text-amber-300',
  ];

  return (
    <main className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden px-4 py-12">
      {/* Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[400px]"
          style={{ background: 'radial-gradient(ellipse, oklch(0.84 0.17 87 / 0.04) 0%, transparent 70%)' }} />
      </div>

      <div className="relative z-10 w-full max-w-2xl flex flex-col gap-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">{game.auctionName}</h1>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-slate-500 text-sm">Game Code:</span>
              <span className="font-mono font-bold tracking-widest text-sm"
                style={{ color: 'oklch(0.84 0.17 87)' }}>
                {gameCode}
              </span>
              <button onClick={copyLink}
                className="text-xs text-slate-500 hover:text-slate-300 underline underline-offset-2 transition-colors">
                Copy invite link
              </button>
            </div>
          </div>
          <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30 text-xs">
            Waiting for players
          </Badge>
        </div>

        {/* Game config summary */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Teams', value: `${teams?.length ?? 0} / ${game.maxTeams}` },
            { label: 'Budget / Team', value: formatPrice(game.budgetPerTeam) },
            { label: 'Min Players', value: game.minPlayersPerTeam },
            { label: 'Bid Increment', value: formatPrice(game.bidIncrement) },
          ].map(item => (
            <div key={item.label} className="rounded-xl p-3 border border-white/10 bg-white/[0.03] text-center">
              <p className="text-xl font-bold text-white">{item.value}</p>
              <p className="text-xs text-slate-500 mt-0.5">{item.label}</p>
            </div>
          ))}
        </div>

        {/* Teams grid */}
        <Card className="p-5 border-white/10 bg-[oklch(0.12_0.028_265)]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">Teams Joined</h2>
            <span className="text-sm text-slate-400">
              {teams?.length ?? 0} of {game.maxTeams} slots filled
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {(teams ?? []).map(team => {
              const isMe = team._id === myTeamId || team._id === myTeam?._id;
              return (
                <div key={team._id}
                  className={`rounded-xl p-4 border flex items-center gap-3 transition-all
                    ${isMe
                      ? 'border-[oklch(0.84_0.17_87/0.4)] bg-[oklch(0.84_0.17_87/0.05)]'
                      : 'border-white/10 bg-white/[0.03]'}`}>
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold text-white flex-shrink-0 overflow-hidden"
                    style={{ background: team.logoColor }}>
                    {team.logoUrl
                      ? <img src={team.logoUrl} alt={team.name} className="w-full h-full object-cover" />
                      : team.name.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase()
                    }
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="font-semibold text-white text-sm truncate">{team.name}</p>
                      {isMe && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded font-medium"
                          style={{ background: 'oklch(0.84 0.17 87 / 0.2)', color: 'oklch(0.84 0.17 87)' }}>
                          You
                        </span>
                      )}
                      {team.isHost && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded font-medium bg-purple-500/20 text-purple-300">
                          Host
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 truncate">{team.ownerName}</p>
                  </div>
                  <div className="ml-auto">
                    <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                  </div>
                </div>
              );
            })}

            {/* Empty slots */}
            {Array.from({ length: Math.max(0, game.maxTeams - (teams?.length ?? 0)) }).map((_, i) => (
              <div key={`empty-${i}`}
                className="rounded-xl p-4 border border-dashed border-white/10 flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-white/5 border border-dashed border-white/15 flex items-center justify-center text-xl text-slate-600">
                  +
                </div>
                <p className="text-sm text-slate-600">Waiting...</p>
              </div>
            ))}
          </div>
        </Card>

        {/* Pool count preview */}
        {game.poolCount > 0 && (
          <Card className="p-5 border-white/10 bg-[oklch(0.12_0.028_265)]">
            <h2 className="font-semibold text-white mb-4">Auction Pools</h2>
            <div className={`grid gap-3`} style={{ gridTemplateColumns: `repeat(${Math.min(game.poolCount, 4)}, 1fr)` }}>
              {Array.from({ length: game.poolCount }).map((_, i) => (
                <div key={i} className={`rounded-xl p-3 border text-center ${poolColors[i % poolColors.length]}`}>
                  <div className="text-2xl mb-1">{poolIcons[i % poolIcons.length]}</div>
                  <p className="font-medium text-sm">Pool {i + 1}</p>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Host controls */}
        {isHost ? (
          <div className="flex flex-col gap-3">
            {!allJoined && (
              <div className="rounded-xl p-4 border border-amber-500/30 bg-amber-500/10 text-center">
                <p className="text-amber-300 text-sm">
                  Waiting for {game.maxTeams - (teams?.length ?? 0)} more team{game.maxTeams - (teams?.length ?? 0) !== 1 ? 's' : ''} to join.
                  You can start early if you want.
                </p>
              </div>
            )}
            <Button
              onClick={handleStartAuction}
              disabled={starting}
              className="w-full h-13 font-bold text-base text-[#0a0e1a]"
              style={{ background: 'linear-gradient(135deg, oklch(0.84 0.17 87), oklch(0.76 0.15 80))' }}
            >
              {starting ? 'Starting...' : '🚀 Start Auction'}
            </Button>
          </div>
        ) : (
          <div className="rounded-xl p-5 border border-white/10 bg-white/[0.03] text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              <p className="text-white font-medium">Waiting for host to start the auction</p>
            </div>
            <p className="text-slate-500 text-sm">Sit tight! The host will kick things off soon.</p>
          </div>
        )}
      </div>
    </main>
  );
}
