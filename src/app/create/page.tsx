'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import * as XLSX from 'xlsx';
import { useMutation } from 'convex/react';
import { api } from '../../../convex/_generated/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { formatPrice, getRoleBadgeStyle } from '@/lib/mock-data';
import { saveTeamId } from '@/lib/session';
import { useUser } from '@clerk/nextjs';
import type { Player, ExcelPlayerRow, PlayerRole } from '@/lib/types';

// ─── Step indicator ──────────────────────────────────────────────────────────

function StepIndicator({ current, total }: { current: number; total: number }) {
  const labels = ['Game Settings', 'Player Roster', 'Review & Create'];
  return (
    <div className="flex items-center gap-0 w-full max-w-sm mx-auto mb-8">
      {labels.map((label, i) => {
        const stepNum = i + 1;
        const done = current > stepNum;
        const active = current === stepNum;
        return (
          <div key={i} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all
                ${done ? 'bg-green-500 text-white' : active
                  ? 'text-[#0a0e1a] font-bold'
                  : 'bg-white/5 text-slate-500 border border-white/10'}`}
                style={active ? { background: 'linear-gradient(135deg, oklch(0.84 0.17 87), oklch(0.76 0.15 80))' } : {}}>
                {done ? '✓' : stepNum}
              </div>
              <span className={`text-[10px] font-medium whitespace-nowrap ${active ? 'text-white' : 'text-slate-500'}`}>
                {label}
              </span>
            </div>
            {i < total - 1 && (
              <div className={`flex-1 h-px mx-1 mb-5 transition-colors ${done ? 'bg-green-500/50' : 'bg-white/10'}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Step 1: Game Settings ───────────────────────────────────────────────────

const PRESET_COLORS = [
  '#1D4ED8', '#DC2626', '#D97706', '#7C3AED',
  '#059669', '#DB2777', '#0891B2', '#EA580C',
];

type Settings = {
  auctionName: string;
  maxTeams: number;
  budgetPerTeam: number;
  minPlayers: number;
  bidIncrement: number;
  hostTeamName: string;
  hostOwnerName: string;
  hostLogoColor: string;
};

function Step1({ settings, onChange, onNext }: {
  settings: Settings;
  onChange: (s: Settings) => void;
  onNext: () => void;
}) {
  function update(key: keyof Settings, value: string | number) {
    onChange({ ...settings, [key]: value });
  }

  const valid = settings.auctionName.trim().length >= 3
    && settings.maxTeams >= 2
    && settings.budgetPerTeam >= 500
    && settings.minPlayers >= 1
    && settings.bidIncrement >= 5
    && settings.hostTeamName.trim().length >= 1
    && settings.hostOwnerName.trim().length >= 1;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Label className="text-slate-300 text-sm mb-2 block">Auction Name</Label>
        <Input
          placeholder="e.g. IPL 2025 Mega Auction"
          value={settings.auctionName}
          onChange={e => update('auctionName', e.target.value)}
          className="bg-white/5 border-white/15 text-white placeholder:text-slate-600 h-11"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label className="text-slate-300 text-sm mb-2 block">Max Teams</Label>
          <Input
            type="number" min={2} max={8}
            value={settings.maxTeams}
            onChange={e => update('maxTeams', parseInt(e.target.value) || 2)}
            className="bg-white/5 border-white/15 text-white h-11"
          />
          <p className="text-xs text-slate-500 mt-1">2 – 8 teams</p>
        </div>
        <div>
          <Label className="text-slate-300 text-sm mb-2 block">Min Players / Team</Label>
          <Input
            type="number" min={1} max={25}
            value={settings.minPlayers}
            onChange={e => update('minPlayers', parseInt(e.target.value) || 1)}
            className="bg-white/5 border-white/15 text-white h-11"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label className="text-slate-300 text-sm mb-2 block">Budget per Team (₹ Lakhs)</Label>
          <Input
            type="number" min={500} step={100}
            value={settings.budgetPerTeam}
            onChange={e => update('budgetPerTeam', parseInt(e.target.value) || 500)}
            className="bg-white/5 border-white/15 text-white h-11"
          />
          <p className="text-xs text-slate-500 mt-1">= {formatPrice(settings.budgetPerTeam)}</p>
        </div>
        <div>
          <Label className="text-slate-300 text-sm mb-2 block">Bid Increment (₹ Lakhs)</Label>
          <Input
            type="number" min={5} step={5}
            value={settings.bidIncrement}
            onChange={e => update('bidIncrement', parseInt(e.target.value) || 5)}
            className="bg-white/5 border-white/15 text-white h-11"
          />
          <p className="text-xs text-slate-500 mt-1">= {formatPrice(settings.bidIncrement)}</p>
        </div>
      </div>

      {/* Summary preview */}
      <div className="rounded-xl p-4 border border-white/10 bg-white/[0.03]">
        <p className="text-xs text-slate-500 mb-2 font-medium uppercase tracking-wider">Summary</p>
        <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm">
          <span className="text-slate-400">Total auction pool</span>
          <span className="text-white font-medium">{formatPrice(settings.budgetPerTeam * settings.maxTeams)}</span>
          <span className="text-slate-400">Budget per team</span>
          <span className="text-white font-medium">{formatPrice(settings.budgetPerTeam)}</span>
          <span className="text-slate-400">Bid increment</span>
          <span className="text-white font-medium">{formatPrice(settings.bidIncrement)}</span>
        </div>
      </div>

      {/* Host team section */}
      <div className="rounded-xl p-4 border border-white/10 bg-white/[0.03] flex flex-col gap-4">
        <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Your Team</p>

        <div>
          <Label className="text-slate-300 text-sm mb-2 block">Team Name</Label>
          <Input
            placeholder="e.g. Mumbai Mavericks"
            value={settings.hostTeamName}
            onChange={e => update('hostTeamName', e.target.value)}
            className="bg-white/5 border-white/15 text-white placeholder:text-slate-600 h-11"
            maxLength={30}
          />
        </div>

        <div>
          <Label className="text-slate-300 text-sm mb-2 block">Your Name</Label>
          <Input
            placeholder="e.g. Rahul"
            value={settings.hostOwnerName}
            onChange={e => update('hostOwnerName', e.target.value)}
            className="bg-white/5 border-white/15 text-white placeholder:text-slate-600 h-11"
            maxLength={30}
          />
        </div>

        <div>
          <Label className="text-slate-300 text-sm mb-3 block">Team Color</Label>
          <div className="flex gap-2 flex-wrap">
            {PRESET_COLORS.map(color => (
              <button
                key={color}
                onClick={() => update('hostLogoColor', color)}
                className="w-9 h-9 rounded-lg transition-all"
                style={{
                  background: color,
                  outline: settings.hostLogoColor === color ? '3px solid white' : '3px solid transparent',
                  outlineOffset: '2px',
                }}
              />
            ))}
          </div>
        </div>
      </div>

      <Button
        disabled={!valid}
        onClick={onNext}
        className="w-full h-11 font-semibold text-[#0a0e1a]"
        style={{ background: valid ? 'linear-gradient(135deg, oklch(0.84 0.17 87), oklch(0.76 0.15 80))' : undefined }}
      >
        Next: Upload Players →
      </Button>
    </div>
  );
}

// ─── Step 2: Upload Roster ───────────────────────────────────────────────────

const VALID_ROLES: PlayerRole[] = ['Batsman', 'Bowler', 'All-Rounder', 'Wicket-Keeper'];

function normaliseRole(raw: string): PlayerRole {
  const r = raw.trim();
  if (/^batsman$/i.test(r) || /^batter$/i.test(r)) return 'Batsman';
  if (/^bowler$/i.test(r)) return 'Bowler';
  if (/^all.?rounder$/i.test(r)) return 'All-Rounder';
  if (/^wicket.?keeper$/i.test(r) || /^wk$/i.test(r)) return 'Wicket-Keeper';
  return 'Batsman'; // fallback
}

function parseExcel(data: ArrayBuffer): Player[] {
  const wb = XLSX.read(data, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<ExcelPlayerRow>(sheet);

  return rows.map((row, idx) => {
    const role = normaliseRole(String(row.Role ?? 'Batsman'));
    const poolMap: Record<PlayerRole, number> = {
      'Batsman': 0, 'Wicket-Keeper': 0,
      'Bowler': 1,
      'All-Rounder': 2,
    };
    const name = String(row.Name ?? `Player ${idx + 1}`);
    return {
      id: `player-${idx}`,
      name,
      age: Number(row.Age ?? 25),
      role,
      nationality: String(row.Nationality ?? 'India'),
      poolIndex: poolMap[role],
      imageInitials: name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase(),
      basePrice: Number(row['Base Price'] ?? 100),
      stats: {
        matches: Number(row.Matches ?? undefined) || undefined,
        runs: Number(row.Runs ?? undefined) || undefined,
        average: Number(row.Average ?? undefined) || undefined,
        strikeRate: Number(row['Strike Rate'] ?? undefined) || undefined,
        hundreds: Number(row['100s'] ?? undefined) || undefined,
        fifties: Number(row['50s'] ?? undefined) || undefined,
        wickets: Number(row.Wickets ?? undefined) || undefined,
        economy: Number(row.Economy ?? undefined) || undefined,
        bowlingAverage: Number(row['Bowling Average'] ?? undefined) || undefined,
        bestFigures: String(row['Best Figures'] ?? '') || undefined,
      },
    };
  });
}

function Step2({ players, onPlayersChange, onNext, onBack }: {
  players: Player[];
  onPlayersChange: (p: Player[]) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function processFile(file: File) {
    if (!file.name.match(/\.(xlsx|xls|csv)$/i)) {
      toast.error('Please upload an Excel (.xlsx / .xls) or CSV file');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = parseExcel(e.target!.result as ArrayBuffer);
        if (parsed.length === 0) { toast.error('No players found in file'); return; }
        onPlayersChange(parsed);
        toast.success(`Loaded ${parsed.length} players successfully`);
      } catch {
        toast.error('Failed to parse file. Check the format.');
      }
    };
    reader.readAsArrayBuffer(file);
  }

  const grouped = players.reduce<Record<string, Player[]>>((acc, p) => {
    if (!acc[p.role]) acc[p.role] = [];
    acc[p.role].push(p);
    return acc;
  }, {});

  return (
    <div className="flex flex-col gap-6">
      {/* Upload area */}
      <div
        className={`rounded-xl border-2 border-dashed p-8 flex flex-col items-center gap-3 cursor-pointer transition-all
          ${dragging ? 'border-[oklch(0.84_0.17_87)] bg-[oklch(0.84_0.17_87/0.05)]' : 'border-white/15 hover:border-white/25'}`}
        onClick={() => fileRef.current?.click()}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) processFile(f); }}
      >
        <div className="text-4xl">{players.length > 0 ? '✅' : '📊'}</div>
        <div className="text-center">
          <p className="text-white font-medium">
            {players.length > 0 ? `${players.length} players loaded` : 'Upload Player Roster'}
          </p>
          <p className="text-slate-500 text-sm mt-1">
            {players.length > 0 ? 'Click to replace file' : 'Drag & drop or click to upload .xlsx / .csv'}
          </p>
        </div>
        <input
          ref={fileRef} type="file" accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={e => { const f = e.target.files?.[0]; if (f) processFile(f); }}
        />
      </div>

      {/* Expected format hint */}
      <div className="rounded-xl p-4 border border-white/10 bg-white/[0.03]">
        <p className="text-xs font-medium text-slate-400 mb-2 uppercase tracking-wider">Expected Columns</p>
        <div className="flex flex-wrap gap-1.5">
          {['Name*', 'Age*', 'Role*', 'Nationality', 'Base Price*', 'Matches', 'Runs', 'Average',
            'Strike Rate', '100s', '50s', 'Wickets', 'Economy', 'Bowling Average', 'Best Figures'].map(col => (
            <span key={col} className={`px-2 py-0.5 rounded text-[11px] font-mono
              ${col.endsWith('*') ? 'bg-[oklch(0.84_0.17_87/0.15)] text-[oklch(0.84_0.17_87)] border border-[oklch(0.84_0.17_87/0.3)]'
              : 'bg-white/5 text-slate-400 border border-white/10'}`}>
              {col}
            </span>
          ))}
        </div>
        <p className="text-xs text-slate-600 mt-2">* Required · Role: Batsman, Bowler, All-Rounder, Wicket-Keeper</p>
      </div>

      {/* Player preview */}
      {players.length > 0 && (
        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium text-slate-300">Player Pools</p>
          {Object.entries(grouped).map(([role, rolePlayers]) => (
            <div key={role} className="rounded-xl border border-white/10 bg-white/[0.03] overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <Badge className={`text-xs border ${getRoleBadgeStyle(role)}`}>{role}</Badge>
                </div>
                <span className="text-xs text-slate-500">{rolePlayers.length} players</span>
              </div>
              <div className="max-h-40 overflow-y-auto scrollbar-thin">
                {rolePlayers.map(p => (
                  <div key={p.id} className="flex items-center justify-between px-4 py-2 text-sm border-b border-white/5 last:border-0">
                    <span className="text-white">{p.name}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-slate-500 text-xs">Age {p.age}</span>
                      <span className="text-[oklch(0.84_0.17_87)] font-medium text-xs">{formatPrice(p.basePrice)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-3">
        <Button variant="outline" onClick={onBack}
          className="flex-1 h-11 border-white/15 bg-white/5 text-slate-300 hover:bg-white/10">
          ← Back
        </Button>
        <Button
          disabled={players.length === 0}
          onClick={onNext}
          className="flex-1 h-11 font-semibold text-[#0a0e1a]"
          style={{ background: players.length > 0 ? 'linear-gradient(135deg, oklch(0.84 0.17 87), oklch(0.76 0.15 80))' : undefined }}
        >
          Review & Create →
        </Button>
      </div>
    </div>
  );
}

// ─── Step 3: Review ──────────────────────────────────────────────────────────

function Step3({ settings, players, onBack, onCreate, loading }: {
  settings: Settings;
  players: Player[];
  onBack: () => void;
  onCreate: () => void;
  loading: boolean;
}) {
  const grouped = players.reduce<Record<string, Player[]>>((acc, p) => {
    if (!acc[p.role]) acc[p.role] = [];
    acc[p.role].push(p);
    return acc;
  }, {});

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-xl p-5 border border-white/10 bg-white/[0.03] flex flex-col gap-4">
        <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Auction Settings</p>
        <Separator className="bg-white/10" />
        <div className="grid grid-cols-2 gap-3 text-sm">
          {[
            ['Name', settings.auctionName],
            ['Max Teams', `${settings.maxTeams} teams`],
            ['Budget / Team', formatPrice(settings.budgetPerTeam)],
            ['Min Players / Team', `${settings.minPlayers} players`],
            ['Bid Increment', formatPrice(settings.bidIncrement)],
            ['Total Players', `${players.length} players`],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-slate-500">{label}</p>
              <p className="text-white font-medium">{value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl p-5 border border-white/10 bg-white/[0.03] flex flex-col gap-4">
        <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Your Team</p>
        <Separator className="bg-white/10" />
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold text-white"
            style={{ background: settings.hostLogoColor }}>
            {settings.hostTeamName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || '??'}
          </div>
          <div>
            <p className="text-white font-medium">{settings.hostTeamName}</p>
            <p className="text-slate-400 text-sm">{settings.hostOwnerName}</p>
          </div>
        </div>
      </div>

      <div className="rounded-xl p-5 border border-white/10 bg-white/[0.03] flex flex-col gap-3">
        <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Player Pools</p>
        <Separator className="bg-white/10" />
        {Object.entries(grouped).map(([role, rolePlayers]) => (
          <div key={role} className="flex items-center justify-between text-sm">
            <Badge className={`text-xs border ${getRoleBadgeStyle(role)}`}>{role}</Badge>
            <span className="text-slate-300">{rolePlayers.length} players</span>
          </div>
        ))}
      </div>

      <div className="flex gap-3">
        <Button variant="outline" onClick={onBack} disabled={loading}
          className="flex-1 h-11 border-white/15 bg-white/5 text-slate-300 hover:bg-white/10">
          ← Back
        </Button>
        <Button
          onClick={onCreate}
          disabled={loading}
          className="flex-1 h-11 font-bold text-[#0a0e1a]"
          style={{ background: 'linear-gradient(135deg, oklch(0.84 0.17 87), oklch(0.76 0.15 80))' }}
        >
          {loading ? 'Creating...' : '🚀 Create Auction'}
        </Button>
      </div>
    </div>
  );
}

// ─── Game Created Success ────────────────────────────────────────────────────

function GameCreated({ gameCode, onGoToLobby }: { gameCode: string; onGoToLobby: () => void }) {
  const [copied, setCopied] = useState(false);

  function copy() {
    navigator.clipboard.writeText(gameCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex flex-col items-center gap-8 py-6 text-center">
      <div className="w-20 h-20 rounded-full flex items-center justify-center text-4xl"
        style={{ background: 'linear-gradient(135deg, oklch(0.55 0.2 145 / 0.2), oklch(0.55 0.2 145 / 0.1))', border: '2px solid oklch(0.55 0.2 145 / 0.5)' }}>
        🎉
      </div>
      <div>
        <h2 className="text-2xl font-bold text-white">Auction Created!</h2>
        <p className="text-slate-400 mt-1 text-sm">Share the code with your friends to let them join</p>
      </div>

      <div className="w-full rounded-2xl p-6 border border-white/10 bg-white/[0.03]">
        <p className="text-xs text-slate-500 mb-3 uppercase tracking-wider">Game Code</p>
        <div className="text-5xl font-bold font-mono tracking-widest mb-4"
          style={{ color: 'oklch(0.84 0.17 87)' }}>
          {gameCode}
        </div>
        <Button
          onClick={copy}
          className="w-full h-10 text-sm border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
          variant="outline"
        >
          {copied ? '✓ Copied!' : 'Copy Code'}
        </Button>
      </div>

      <Button
        onClick={onGoToLobby}
        className="w-full h-12 font-bold text-[#0a0e1a] text-base"
        style={{ background: 'linear-gradient(135deg, oklch(0.84 0.17 87), oklch(0.76 0.15 80))' }}
      >
        Go to Lobby →
      </Button>
    </div>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function CreatePage() {
  const router = useRouter();
  const { user } = useUser();
  const createGameMutation = useMutation(api.games.createGame);

  const [step, setStep] = useState(1);
  const [gameCode, setGameCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState<Settings>({
    auctionName: '',
    maxTeams: 4,
    budgetPerTeam: 9000,
    minPlayers: 5,
    bidIncrement: 25,
    hostTeamName: '',
    hostOwnerName: '',
    hostLogoColor: '#1D4ED8',
  });
  const [players, setPlayers] = useState<Player[]>([]);

  async function handleCreate() {
    setLoading(true);
    try {
      const result = await createGameMutation({
        auctionName: settings.auctionName,
        maxTeams: settings.maxTeams,
        budgetPerTeam: settings.budgetPerTeam,
        minPlayersPerTeam: settings.minPlayers,
        bidIncrement: settings.bidIncrement,
        hostTeamName: settings.hostTeamName,
        hostOwnerName: settings.hostOwnerName || user?.fullName || user?.firstName || 'Host',
        hostLogoColor: settings.hostLogoColor,
        players: players.map(p => ({
          name: p.name,
          age: p.age,
          role: p.role,
          nationality: p.nationality,
          poolIndex: p.poolIndex,
          imageInitials: p.imageInitials,
          basePrice: p.basePrice,
          stats: {
            matches: p.stats.matches,
            runs: p.stats.runs,
            average: p.stats.average,
            strikeRate: p.stats.strikeRate,
            hundreds: p.stats.hundreds,
            fifties: p.stats.fifties,
            wickets: p.stats.wickets,
            economy: p.stats.economy,
            bowlingAverage: p.stats.bowlingAverage,
            bestFigures: p.stats.bestFigures,
          },
        })),
      });
      saveTeamId(result.gameCode, result.teamId);
      setGameCode(result.gameCode);
      setStep(4);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to create game');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden px-4 py-12">
      {/* Background glows */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px]"
          style={{ background: 'radial-gradient(ellipse, oklch(0.84 0.17 87 / 0.05) 0%, transparent 70%)' }} />
      </div>

      <div className="relative z-10 w-full max-w-lg">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <button onClick={() => router.push('/')}
            className="w-9 h-9 rounded-lg border border-white/10 bg-white/5 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all">
            ←
          </button>
          <div>
            <h1 className="text-2xl font-bold text-white">Create Auction</h1>
            <p className="text-slate-500 text-sm">Set up your IPL-style auction</p>
          </div>
        </div>

        {step < 4 && <StepIndicator current={step} total={3} />}

        <Card className="p-6 border-white/10 bg-[oklch(0.12_0.028_265)]">
          {step === 1 && (
            <Step1 settings={settings} onChange={setSettings} onNext={() => setStep(2)} />
          )}
          {step === 2 && (
            <Step2 players={players} onPlayersChange={setPlayers} onNext={() => setStep(3)} onBack={() => setStep(1)} />
          )}
          {step === 3 && (
            <Step3 settings={settings} players={players} onBack={() => setStep(2)} onCreate={handleCreate} loading={loading} />
          )}
          {step === 4 && gameCode && (
            <GameCreated gameCode={gameCode} onGoToLobby={() => router.push(`/lobby/${gameCode}`)} />
          )}
        </Card>
      </div>
    </main>
  );
}
