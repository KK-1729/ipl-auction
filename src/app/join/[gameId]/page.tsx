'use client';

import { useState, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useMutation } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';
import { saveTeamId } from '@/lib/session';

const PRESET_COLORS = [
  '#1D4ED8', '#DC2626', '#D97706', '#7C3AED',
  '#059669', '#DB2777', '#0891B2', '#EA580C',
];

export default function JoinPage() {
  const router = useRouter();
  const params = useParams();
  const gameCode = (params.gameId as string).toUpperCase();

  const joinGameMutation = useMutation(api.teams.joinGame);
  const generateLogoUploadUrl = useMutation(api.teams.generateLogoUploadUrl);

  const [teamName, setTeamName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [selectedColor, setSelectedColor] = useState(PRESET_COLORS[0]);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [joining, setJoining] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const initials = teamName
    .split(' ')
    .map(w => w[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase() || '??';

  function handleLogoUpload(file: File) {
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image must be under 2MB');
      return;
    }
    const url = URL.createObjectURL(file);
    setLogoPreview(url);
    setLogoFile(file);
  }

  async function handleJoin() {
    if (!teamName.trim()) { toast.error('Team name is required'); return; }
    if (!ownerName.trim()) { toast.error('Your name is required'); return; }
    setJoining(true);
    try {
      // Upload logo if one was selected
      let logoStorageId: string | undefined;
      if (logoFile) {
        const uploadUrl = await generateLogoUploadUrl({});
        const uploadResponse = await fetch(uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': logoFile.type },
          body: logoFile,
        });
        if (!uploadResponse.ok) throw new Error('Logo upload failed');
        const { storageId } = await uploadResponse.json();
        logoStorageId = storageId;
      }

      const result = await joinGameMutation({
        gameCode,
        teamName: teamName.trim(),
        ownerName: ownerName.trim(),
        logoColor: selectedColor,
        logoStorageId: logoStorageId as any,
      });

      saveTeamId(gameCode, result.teamId);
      router.push(`/lobby/${gameCode}`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to join game');
      setJoining(false);
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden px-4 py-12">
      {/* Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px]"
          style={{ background: 'radial-gradient(ellipse, oklch(0.68 0.18 35 / 0.06) 0%, transparent 70%)' }} />
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <button onClick={() => router.push('/')}
            className="w-9 h-9 rounded-lg border border-white/10 bg-white/5 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all">
            ←
          </button>
          <div>
            <h1 className="text-2xl font-bold text-white">Join Auction</h1>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-slate-500 text-sm">Game Code:</span>
              <span className="font-mono font-bold tracking-widest text-sm"
                style={{ color: 'oklch(0.84 0.17 87)' }}>
                {gameCode}
              </span>
            </div>
          </div>
        </div>

        <Card className="p-6 border-white/10 bg-[oklch(0.12_0.028_265)]">
          <div className="flex flex-col gap-6">
            {/* Logo preview */}
            <div className="flex flex-col items-center gap-4">
              <div
                className="w-24 h-24 rounded-2xl flex items-center justify-center text-3xl font-bold text-white cursor-pointer relative overflow-hidden transition-transform hover:scale-105"
                style={{ background: logoPreview ? 'transparent' : selectedColor, border: `3px solid ${selectedColor}33` }}
                onClick={() => fileRef.current?.click()}
              >
                {logoPreview
                  ? <img src={logoPreview} alt="Logo" className="w-full h-full object-cover" />
                  : initials
                }
                <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                  <span className="text-white text-sm font-medium">Upload</span>
                </div>
              </div>
              <p className="text-xs text-slate-500">Click logo to upload image</p>
              <input
                ref={fileRef} type="file" accept="image/*" className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) handleLogoUpload(f); }}
              />
            </div>

            <Separator />

            {/* Team info */}
            <div>
              <Label className="text-slate-300 text-sm mb-2 block">Team Name</Label>
              <Input
                placeholder="e.g. Mumbai Mavericks"
                value={teamName}
                onChange={e => setTeamName(e.target.value)}
                className="bg-white/5 border-white/15 text-white placeholder:text-slate-600 h-11"
                maxLength={30}
              />
            </div>

            <div>
              <Label className="text-slate-300 text-sm mb-2 block">Your Name</Label>
              <Input
                placeholder="e.g. Rahul"
                value={ownerName}
                onChange={e => setOwnerName(e.target.value)}
                className="bg-white/5 border-white/15 text-white placeholder:text-slate-600 h-11"
                maxLength={30}
              />
            </div>

            {/* Color picker */}
            {!logoPreview && (
              <div>
                <Label className="text-slate-300 text-sm mb-3 block">Team Color</Label>
                <div className="flex gap-2 flex-wrap">
                  {PRESET_COLORS.map(color => (
                    <button
                      key={color}
                      onClick={() => setSelectedColor(color)}
                      className="w-9 h-9 rounded-lg transition-all"
                      style={{
                        background: color,
                        outline: selectedColor === color ? `3px solid white` : '3px solid transparent',
                        outlineOffset: '2px',
                      }}
                    />
                  ))}
                </div>
              </div>
            )}

            <Button
              onClick={handleJoin}
              disabled={joining || !teamName.trim() || !ownerName.trim()}
              className="w-full h-12 font-bold text-base text-[#0a0e1a]"
              style={{ background: 'linear-gradient(135deg, oklch(0.84 0.17 87), oklch(0.76 0.15 80))' }}
            >
              {joining ? 'Joining...' : '🏏 Join Auction'}
            </Button>
          </div>
        </Card>
      </div>
    </main>
  );
}

function Separator() {
  return <div className="h-px bg-white/10 w-full" />;
}
