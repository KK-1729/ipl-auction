import { saveTeamId, getTeamId } from '@/lib/session';

const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => { store[key] = value; },
    clear: () => { store = {}; },
    removeItem: (key: string) => { delete store[key]; },
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
  writable: true,
});

describe('session helpers', () => {
  beforeEach(() => {
    localStorageMock.clear();
  });

  describe('saveTeamId / getTeamId', () => {
    test('saves and retrieves team ID by game code', () => {
      saveTeamId('ABC12', 'team_123');
      expect(getTeamId('ABC12')).toBe('team_123');
    });

    test('key is stored uppercase', () => {
      saveTeamId('abc12', 'team_456');
      expect(getTeamId('ABC12')).toBe('team_456');
    });

    test('lookup is case-insensitive', () => {
      saveTeamId('GAME1', 'team_a');
      expect(getTeamId('game1')).toBe('team_a');
    });

    test('returns null for unknown game code', () => {
      expect(getTeamId('UNKNOWN')).toBeNull();
    });

    test('overwrites existing team ID for same game', () => {
      saveTeamId('ABC12', 'team_old');
      saveTeamId('ABC12', 'team_new');
      expect(getTeamId('ABC12')).toBe('team_new');
    });

    test('stores different game codes independently', () => {
      saveTeamId('GAME1', 'team_a');
      saveTeamId('GAME2', 'team_b');
      expect(getTeamId('GAME1')).toBe('team_a');
      expect(getTeamId('GAME2')).toBe('team_b');
    });
  });
});
