export function saveTeamId(gameCode: string, teamId: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(`ipl_team_${gameCode.toUpperCase()}`, teamId);
}

export function getTeamId(gameCode: string): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(`ipl_team_${gameCode.toUpperCase()}`);
}
