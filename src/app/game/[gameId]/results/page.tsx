'use client';

import { useRouter, useParams } from 'next/navigation';
import { useQuery } from 'convex/react';
import { api } from '../../../../../convex/_generated/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatPrice, getRoleBadgeStyle } from '@/lib/mock-data';

// ─── Types ────────────────────────────────────────────────────────────────────

type TeamResult = {
  _id: string;
  name: string;
  ownerName: string;
  logoColor: string;
  logoUrl?: string | null;
  remainingBudget: number;
  playerCount: number;
  players: Array<{
    _id: string;
    name: string;
    age: number;
    role: string;
    basePrice: number;
    soldPrice?: number;
    imageInitials: string;
  }>;
  totalBudget: number;
};

// ─── Team Squad Card ──────────────────────────────────────────────────────────

function TeamSquadCard({ team }: { team: TeamResult }) {
  const spentBudget = team.totalBudget - team.remainingBudget;
  const spentPct = team.totalBudget > 0 ? (spentBudget / team.totalBudget) * 100 : 0;
  const logoInitials = team.name.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase();

  const byRole = team.players.reduce<Record<string, typeof team.players>>((acc, p) => {
    if (!acc[p.role]) acc[p.role] = [];
    acc[p.role].push(p);
    return acc;
  }, {});

  return (
    <Card className="border-white/10 bg-[oklch(0.12_0.028_265)] overflow-hidden">
      {/* Team header */}
      <div className="p-5 border-b border-white/10"
        style={{ background: `linear-gradient(135deg, ${team.logoColor}22, transparent)` }}>
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-bold text-white overflow-hidden"
            style={{ background: team.logoColor }}>
            {team.logoUrl
              ? <img src={team.logoUrl} alt={team.name} className="w-full h-full object-cover" />
              : logoInitials
            }
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-white text-lg">{team.name}</h3>
            <p className="text-slate-400 text-sm">{team.ownerName}</p>
          </div>
          <div className="text-right">
            <p className="text-white font-bold text-xl">{formatPrice(spentBudget)}</p>
            <p className="text-slate-500 text-xs">spent of {formatPrice(team.totalBudget)}</p>
          </div>
        </div>

        {/* Budget bar */}
        <div className="mt-4">
          <div className="flex justify-between text-xs text-slate-500 mb-1.5">
            <span>Budget used</span>
            <span className="text-white">{formatPrice(team.remainingBudget)} remaining</span>
          </div>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full rounded-full transition-all"
              style={{
                width: `${spentPct}%`,
                background: `linear-gradient(90deg, ${team.logoColor}, ${team.logoColor}aa)`,
              }} />
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3 mt-4">
          {[
            { label: 'Players', value: team.players.length },
            { label: 'Avg Spend', value: team.players.length > 0 ? formatPrice(Math.round(spentBudget / team.players.length)) : '—' },
            { label: 'Remaining', value: formatPrice(team.remainingBudget) },
          ].map(item => (
            <div key={item.label} className="text-center rounded-lg py-2 bg-white/[0.04] border border-white/8">
              <p className="text-white font-bold text-sm">{item.value}</p>
              <p className="text-slate-500 text-[10px] mt-0.5">{item.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Players by role */}
      <div className="p-5 flex flex-col gap-4">
        {Object.entries(byRole).map(([role, players]) => (
          <div key={role}>
            <div className="flex items-center gap-2 mb-2">
              <Badge className={`text-xs border ${getRoleBadgeStyle(role)}`}>{role}</Badge>
              <span className="text-xs text-slate-500">{players.length}</span>
            </div>
            <div className="flex flex-col gap-1.5">
              {players.map(player => (
                <div key={player._id} className="flex items-center justify-between py-2 px-3 rounded-lg bg-white/[0.03] border border-white/8 text-sm">
                  <div>
                    <span className="text-white font-medium">{player.name}</span>
                    <span className="text-slate-500 text-xs ml-2">Age {player.age}</span>
                  </div>
                  <span className="font-bold text-xs" style={{ color: 'oklch(0.84 0.17 87)' }}>
                    {player.soldPrice ? formatPrice(player.soldPrice) : formatPrice(player.basePrice)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
        {team.players.length === 0 && (
          <p className="text-center text-slate-600 text-sm py-4">No players bought</p>
        )}
      </div>
    </Card>
  );
}

// ─── Leaderboard ──────────────────────────────────────────────────────────────

function Leaderboard({ teams }: { teams: TeamResult[] }) {
  const ranked = [...teams].sort((a, b) => b.players.length - a.players.length);
  return (
    <div className="flex flex-col gap-3">
      {ranked.map((team, i) => {
        const spent = team.totalBudget - team.remainingBudget;
        const logoInitials = team.name.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase();
        return (
          <div key={team._id}
            className={`rounded-2xl p-4 border flex items-center gap-4 transition-all
              ${i === 0 ? 'border-[oklch(0.84_0.17_87/0.4)] bg-[oklch(0.84_0.17_87/0.05)]' : 'border-white/10 bg-white/[0.03]'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-lg
              ${i === 0 ? 'text-[#0a0e1a]' : 'text-slate-400'}`}
              style={i === 0 ? { background: 'linear-gradient(135deg, oklch(0.84 0.17 87), oklch(0.76 0.15 80))' } : { background: 'oklch(1 0 0 / 0.08)' }}>
              {i + 1}
            </div>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white flex-shrink-0 overflow-hidden"
              style={{ background: team.logoColor }}>
              {team.logoUrl
                ? <img src={team.logoUrl} alt={team.name} className="w-full h-full object-cover" />
                : logoInitials
              }
            </div>
            <div className="flex-1">
              <p className="font-semibold text-white">{team.name}</p>
              <p className="text-xs text-slate-500">{team.ownerName}</p>
            </div>
            <div className="text-right">
              <p className="font-bold text-white">{team.players.length} players</p>
              <p className="text-xs text-slate-500">spent {formatPrice(spent)}</p>
            </div>
            {i === 0 && <span className="text-2xl">🏆</span>}
          </div>
        );
      })}
    </div>
  );
}

// ─── Unsold Players Panel ─────────────────────────────────────────────────────

function UnsoldPanel({ players }: { players: Array<{ _id: string; name: string; age: number; role: string; basePrice: number; imageInitials: string }> }) {
  if (players.length === 0) {
    return (
      <div className="rounded-2xl p-12 border border-white/10 bg-white/[0.03] text-center">
        <div className="text-5xl mb-3">✅</div>
        <p className="text-white font-semibold">All players were sold!</p>
        <p className="text-slate-400 text-sm mt-1">Every player found a team.</p>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {players.map(player => (
        <div key={player._id}
          className="rounded-xl p-4 border border-white/10 bg-white/[0.03] flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white text-sm"
            style={{ background: 'oklch(1 0 0 / 0.08)' }}>
            {player.imageInitials}
          </div>
          <div>
            <p className="text-white font-medium">{player.name}</p>
            <div className="flex items-center gap-2 mt-0.5">
              <Badge className={`text-[10px] border ${getRoleBadgeStyle(player.role)}`}>{player.role}</Badge>
              <span className="text-xs text-slate-500">Base: {formatPrice(player.basePrice)}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Main Results Page ────────────────────────────────────────────────────────

export default function ResultsPage() {
  const router = useRouter();
  const params = useParams();
  const gameCode = (params.gameId as string).toUpperCase();

  const game = useQuery(api.games.getGameByCode, { gameCode });
  const teams = useQuery(
    api.teams.getTeams,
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

  if (game === undefined || teams === undefined || soldPlayers === undefined || unsoldPlayers === undefined) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-slate-400">Loading results...</p>
      </main>
    );
  }

  // Build team results: map sold players to their teams
  const teamResults: TeamResult[] = (teams ?? []).map(team => {
    const teamPlayers = (soldPlayers ?? [])
      .filter(p => p.soldToTeamId && String(p.soldToTeamId) === String(team._id))
      .map(p => ({
        _id: String(p._id),
        name: p.name,
        age: p.age,
        role: p.role,
        basePrice: p.basePrice,
        soldPrice: p.soldPrice,
        imageInitials: p.imageInitials,
      }));

    return {
      _id: String(team._id),
      name: team.name,
      ownerName: team.ownerName,
      logoColor: team.logoColor,
      logoUrl: team.logoUrl,
      remainingBudget: team.remainingBudget,
      playerCount: team.playerCount,
      players: teamPlayers,
      totalBudget: game?.budgetPerTeam ?? 9000,
    };
  });

  const totalSpent = teamResults.reduce((acc, t) => acc + (t.totalBudget - t.remainingBudget), 0);
  const totalSold = soldPlayers?.length ?? 0;

  return (
    <main className="min-h-screen flex flex-col relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px]"
          style={{ background: 'radial-gradient(ellipse, oklch(0.84 0.17 87 / 0.04) 0%, transparent 70%)' }} />
      </div>

      {/* Header */}
      <header className="relative z-10 border-b border-white/10 px-4 py-3"
        style={{ background: 'oklch(0.10 0.025 265 / 0.9)', backdropFilter: 'blur(10px)' }}>
        <div className="max-w-[1400px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🏆</span>
            <div>
              <h1 className="font-bold text-white">Auction Results</h1>
              <p className="text-[11px] text-slate-500">Game: <span className="font-mono text-slate-400">{gameCode}</span></p>
            </div>
          </div>
          <Button
            onClick={() => router.push('/')}
            className="h-9 px-4 text-sm border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
            variant="outline"
          >
            Back to Home
          </Button>
        </div>
      </header>

      <div className="relative z-10 max-w-[1400px] mx-auto w-full px-4 py-6 flex flex-col gap-6">
        {/* Summary stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Teams', value: teamResults.length, icon: '👥' },
            { label: 'Players Sold', value: totalSold, icon: '🏏' },
            { label: 'Total Spent', value: formatPrice(totalSpent), icon: '💰' },
            { label: 'Unsold', value: unsoldPlayers?.length ?? 0, icon: '📋' },
          ].map(item => (
            <div key={item.label}
              className="rounded-2xl p-4 border border-white/10 bg-[oklch(0.12_0.028_265)] flex items-center gap-3">
              <span className="text-2xl">{item.icon}</span>
              <div>
                <p className="text-xl font-black text-white">{item.value}</p>
                <p className="text-xs text-slate-500">{item.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <Tabs defaultValue="squads">
          <TabsList className="bg-white/5 border border-white/10">
            <TabsTrigger value="squads" className="data-[state=active]:bg-white/10 text-slate-400 data-[state=active]:text-white">
              Team Squads
            </TabsTrigger>
            <TabsTrigger value="leaderboard" className="data-[state=active]:bg-white/10 text-slate-400 data-[state=active]:text-white">
              Leaderboard
            </TabsTrigger>
            <TabsTrigger value="unsold" className="data-[state=active]:bg-white/10 text-slate-400 data-[state=active]:text-white">
              Unsold ({unsoldPlayers?.length ?? 0})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="squads" className="mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {teamResults.map(team => (
                <TeamSquadCard key={team._id} team={team} />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="leaderboard" className="mt-4">
            <div className="max-w-2xl mx-auto">
              <Leaderboard teams={teamResults} />
            </div>
          </TabsContent>

          <TabsContent value="unsold" className="mt-4">
            <UnsoldPanel players={unsoldPlayers ?? []} />
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
}
