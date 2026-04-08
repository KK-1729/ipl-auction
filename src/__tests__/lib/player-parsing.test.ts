// Tests for player role normalization and pool assignment logic.
// These pure functions are extracted from the create page for isolated testing.

function normalizeRole(raw: string): string {
  const r = raw.trim().toLowerCase();
  if (r === 'batsman' || r === 'batter' || r === 'bat') return 'Batsman';
  if (
    r === 'wicket-keeper' ||
    r === 'wicketkeeper' ||
    r === 'wk' ||
    r === 'wk-batsman' ||
    r === 'wk-batter'
  )
    return 'WK';
  if (r === 'bowler' || r === 'bowl') return 'Bowler';
  if (
    r === 'all-rounder' ||
    r === 'allrounder' ||
    r === 'all rounder' ||
    r === 'ar'
  )
    return 'All-Rounder';
  return raw.trim();
}

function getPoolIndex(role: string): number {
  if (role === 'Batsman' || role === 'WK') return 0;
  if (role === 'Bowler') return 1;
  if (role === 'All-Rounder') return 2;
  return 0;
}

describe('normalizeRole', () => {
  test.each([
    ['Batsman', 'Batsman'],
    ['Batter', 'Batsman'],
    ['bat', 'Batsman'],
    ['BATSMAN', 'Batsman'],
  ])('normalizes "%s" → "%s"', (input, expected) => {
    expect(normalizeRole(input)).toBe(expected);
  });

  test.each([
    ['Wicket-Keeper', 'WK'],
    ['WK', 'WK'],
    ['wicketkeeper', 'WK'],
    ['WK-Batsman', 'WK'],
    ['wk-batter', 'WK'],
  ])('normalizes "%s" → "%s"', (input, expected) => {
    expect(normalizeRole(input)).toBe(expected);
  });

  test.each([
    ['Bowler', 'Bowler'],
    ['bowl', 'Bowler'],
    ['BOWLER', 'Bowler'],
  ])('normalizes "%s" → "%s"', (input, expected) => {
    expect(normalizeRole(input)).toBe(expected);
  });

  test.each([
    ['All-Rounder', 'All-Rounder'],
    ['Allrounder', 'All-Rounder'],
    ['All Rounder', 'All-Rounder'],
    ['AR', 'All-Rounder'],
  ])('normalizes "%s" → "%s"', (input, expected) => {
    expect(normalizeRole(input)).toBe(expected);
  });

  test('passes through unrecognised role unchanged', () => {
    expect(normalizeRole('Unknown Role')).toBe('Unknown Role');
  });

  test('trims whitespace', () => {
    expect(normalizeRole('  Batsman  ')).toBe('Batsman');
  });
});

describe('getPoolIndex', () => {
  test('Batsman → pool 0', () => expect(getPoolIndex('Batsman')).toBe(0));
  test('WK → pool 0', () => expect(getPoolIndex('WK')).toBe(0));
  test('Bowler → pool 1', () => expect(getPoolIndex('Bowler')).toBe(1));
  test('All-Rounder → pool 2', () => expect(getPoolIndex('All-Rounder')).toBe(2));
  test('unknown role defaults to pool 0', () => expect(getPoolIndex('Unknown')).toBe(0));
});
