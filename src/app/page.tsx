'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

export default function LandingPage() {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState('');

  function handleJoin() {
    const code = joinCode.trim().toUpperCase();
    if (code.length >= 4) {
      router.push(`/join/${code}`);
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden">
      {/* Background glows */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-[600px] h-[600px] rounded-full"
          style={{ background: 'radial-gradient(circle, oklch(0.84 0.17 87 / 0.06) 0%, transparent 70%)' }} />
        <div className="absolute -bottom-40 -left-40 w-[500px] h-[500px] rounded-full"
          style={{ background: 'radial-gradient(circle, oklch(0.68 0.18 35 / 0.06) 0%, transparent 70%)' }} />
      </div>

      <div className="relative z-10 flex flex-col items-center gap-10 px-4 w-full max-w-md">
        {/* Brand */}
        <div className="flex flex-col items-center gap-5 text-center">
          <div className="relative">
            <div className="w-24 h-24 rounded-full flex items-center justify-center text-5xl"
              style={{ background: 'linear-gradient(135deg, oklch(0.84 0.17 87), oklch(0.72 0.15 75))' }}>
              🏏
            </div>
            <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold shadow-lg"
              style={{ background: 'oklch(0.68 0.18 35)' }}>
              ₹
            </div>
          </div>

          <div>
            <h1 className="text-5xl font-bold tracking-tight"
              style={{ background: 'linear-gradient(135deg, oklch(0.84 0.17 87), oklch(0.78 0.16 80), oklch(0.84 0.17 87))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              IPL Auction
            </h1>
            <p className="text-slate-400 mt-2 text-base leading-relaxed">
              Host your own IPL-style cricket auction with friends
            </p>
          </div>

          <div className="flex gap-2 flex-wrap justify-center">
            <Badge variant="outline" className="text-xs border-white/10 text-slate-400">Real-time bidding</Badge>
            <Badge variant="outline" className="text-xs border-white/10 text-slate-400">Up to 8 teams</Badge>
            <Badge variant="outline" className="text-xs border-white/10 text-slate-400">Custom rosters</Badge>
          </div>
        </div>

        {/* Actions */}
        <div className="w-full flex flex-col gap-4">
          {/* Create */}
          <div className="rounded-2xl p-6 border border-white/10 bg-[oklch(0.12_0.028_265)]">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
                style={{ background: 'oklch(0.84 0.17 87 / 0.12)', border: '1px solid oklch(0.84 0.17 87 / 0.25)' }}>
                🎯
              </div>
              <div>
                <h2 className="font-semibold text-lg text-white">Create Auction</h2>
                <p className="text-sm text-slate-400 mt-0.5">
                  Set up a new auction, upload player roster, invite friends
                </p>
              </div>
            </div>
            <Button
              className="w-full mt-4 h-11 font-semibold text-sm text-[#0a0e1a]"
              style={{ background: 'linear-gradient(135deg, oklch(0.84 0.17 87), oklch(0.76 0.15 80))' }}
              onClick={() => router.push('/create')}
            >
              Create New Auction →
            </Button>
          </div>

          <div className="flex items-center gap-3">
            <Separator className="flex-1 bg-white/10" />
            <span className="text-xs text-slate-500 font-medium">OR</span>
            <Separator className="flex-1 bg-white/10" />
          </div>

          {/* Join */}
          <div className="rounded-2xl p-6 border border-white/10 bg-[oklch(0.12_0.028_265)]">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
                style={{ background: 'oklch(0.68 0.18 35 / 0.12)', border: '1px solid oklch(0.68 0.18 35 / 0.25)' }}>
                🔗
              </div>
              <div>
                <h2 className="font-semibold text-lg text-white">Join Auction</h2>
                <p className="text-sm text-slate-400 mt-0.5">
                  Enter the game code shared by your friend
                </p>
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <Input
                placeholder="e.g. XKCD9"
                value={joinCode}
                onChange={e => setJoinCode(e.target.value.toUpperCase())}
                onKeyDown={e => e.key === 'Enter' && handleJoin()}
                className="h-11 font-mono uppercase tracking-widest text-center text-white border-white/15 bg-white/5 placeholder:text-slate-600 placeholder:normal-case placeholder:tracking-normal"
                maxLength={8}
              />
              <Button
                onClick={handleJoin}
                disabled={joinCode.trim().length < 4}
                className="h-11 px-5 font-semibold text-sm shrink-0 text-white"
                style={{ background: 'oklch(0.68 0.18 35)' }}
              >
                Join
              </Button>
            </div>
          </div>
        </div>

        {/* Demo link */}
        <button
          className="text-xs text-slate-600 hover:text-slate-400 transition-colors underline underline-offset-2"
          onClick={() => router.push('/game/demo')}
        >
          Try the demo auction →
        </button>
      </div>

      <p className="absolute bottom-6 text-xs text-slate-700">
        Built for cricket fans · IPL Auction Simulator
      </p>
    </main>
  );
}
