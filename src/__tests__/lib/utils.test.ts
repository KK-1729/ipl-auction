import { cn } from '@/lib/utils';

describe('cn utility', () => {
  test('merges class names', () => {
    expect(cn('foo', 'bar')).toBe('foo bar');
  });

  test('handles conditional classes — false is excluded', () => {
    expect(cn('foo', false && 'bar', 'baz')).toBe('foo baz');
  });

  test('resolves conflicting tailwind classes (last wins)', () => {
    expect(cn('p-4', 'p-2')).toBe('p-2');
    expect(cn('text-red-500', 'text-blue-500')).toBe('text-blue-500');
  });

  test('handles undefined and null gracefully', () => {
    expect(cn('foo', undefined, null, 'bar')).toBe('foo bar');
  });

  test('handles object syntax', () => {
    expect(cn({ foo: true, bar: false, baz: true })).toBe('foo baz');
  });

  test('handles array syntax', () => {
    expect(cn(['foo', 'bar'])).toBe('foo bar');
  });

  test('returns empty string with no arguments', () => {
    expect(cn()).toBe('');
  });

  test('trims duplicate spaces', () => {
    const result = cn('flex', 'items-center');
    expect(result).not.toContain('  ');
  });
});
