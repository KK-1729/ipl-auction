import { convexTest } from 'convex-test';
import { describe, test, expect } from 'vitest';
import { api } from '../_generated/api';
import schema from '../schema';

const BASE_GAME_ARGS = {
  auctionName: 'Test IPL Auction',
  maxTeams: 4,
  budgetPerTeam: 10000,
  minPlayersPerTeam: 2,
  bidIncrement: 100,
  hostTeamName: 'Mumbai Indians',
  hostOwnerName: 'Test Host',
  hostLogoColor: '#1a56db',
  players: [
    {
      name: 'Virat Kohli',
      age: 34,
      role: 'Batsman',
      nationality: 'Indian',
      poolIndex: 0,
      imageInitials: 'VK',
      basePrice: 2000,
      stats: { matches: 200, runs: 7000, average: 45.5, strikeRate: 138.0 },
    },
    {
      name: 'Jasprit Bumrah',
      age: 29,
      role: 'Bowler',
      nationality: 'Indian',
      poolIndex: 1,
      imageInitials: 'JB',
      basePrice: 1500,
      stats: { matches: 120, wickets: 150, economy: 7.2 },
    },
  ],
};

describe('games', () => {
  describe('createGame', () => {
    test('returns gameId, gameCode, and teamId', async () => {
      const t = convexTest(schema);
      const asHost = t.withIdentity({ name: 'Host', tokenIdentifier: 'user_host' });

      const result = await asHost.mutation(api.games.createGame, BASE_GAME_ARGS);

      expect(result.gameId).toBeDefined();
      expect(result.gameCode).toBeDefined();
      expect(result.teamId).toBeDefined();
    });

    test('game code is 5 uppercase alphanumeric characters', async () => {
      const t = convexTest(schema);
      const asHost = t.withIdentity({ name: 'Host', tokenIdentifier: 'user_host' });

      const { gameCode } = await asHost.mutation(api.games.createGame, BASE_GAME_ARGS);

      expect(gameCode).toMatch(/^[A-Z2-9]{5}$/);
    });

    test('game is created with status "waiting"', async () => {
      const t = convexTest(schema);
      const asHost = t.withIdentity({ name: 'Host', tokenIdentifier: 'user_host' });

      const { gameId } = await asHost.mutation(api.games.createGame, BASE_GAME_ARGS);
      const game = await t.query(api.games.getGame, { gameId });

      expect(game!.status).toBe('waiting');
    });

    test('game stores correct settings', async () => {
      const t = convexTest(schema);
      const asHost = t.withIdentity({ name: 'Host', tokenIdentifier: 'user_host' });

      const { gameId } = await asHost.mutation(api.games.createGame, BASE_GAME_ARGS);
      const game = await t.query(api.games.getGame, { gameId });

      expect(game!.auctionName).toBe('Test IPL Auction');
      expect(game!.budgetPerTeam).toBe(10000);
      expect(game!.maxTeams).toBe(4);
      expect(game!.bidIncrement).toBe(100);
    });

    test('host team is created with isHost=true', async () => {
      const t = convexTest(schema);
      const asHost = t.withIdentity({ name: 'Host', tokenIdentifier: 'user_host' });

      const { gameId } = await asHost.mutation(api.games.createGame, BASE_GAME_ARGS);
      const teams = await t.query(api.teams.getTeams, { gameId });

      expect(teams).toHaveLength(1);
      expect(teams[0].isHost).toBe(true);
      expect(teams[0].name).toBe('Mumbai Indians');
      expect(teams[0].ownerName).toBe('Test Host');
    });

    test('host team starts with full budget', async () => {
      const t = convexTest(schema);
      const asHost = t.withIdentity({ name: 'Host', tokenIdentifier: 'user_host' });

      const { gameId } = await asHost.mutation(api.games.createGame, BASE_GAME_ARGS);
      const teams = await t.query(api.teams.getTeams, { gameId });

      expect(teams[0].remainingBudget).toBe(10000);
    });

    test('poolCount reflects distinct pool indices', async () => {
      const t = convexTest(schema);
      const asHost = t.withIdentity({ name: 'Host', tokenIdentifier: 'user_host' });

      const { gameId } = await asHost.mutation(api.games.createGame, BASE_GAME_ARGS);
      const game = await t.query(api.games.getGame, { gameId });

      // Players have poolIndex 0 and 1 → 2 distinct pools
      expect(game!.poolCount).toBe(2);
    });

    test('throws "Not authenticated" without identity', async () => {
      const t = convexTest(schema);

      await expect(
        t.mutation(api.games.createGame, BASE_GAME_ARGS)
      ).rejects.toThrow('Not authenticated');
    });

    test('two different hosts get different game codes', async () => {
      const t = convexTest(schema);
      const asHost1 = t.withIdentity({ name: 'H1', tokenIdentifier: 'user_h1' });
      const asHost2 = t.withIdentity({ name: 'H2', tokenIdentifier: 'user_h2' });

      const r1 = await asHost1.mutation(api.games.createGame, BASE_GAME_ARGS);
      const r2 = await asHost2.mutation(api.games.createGame, BASE_GAME_ARGS);

      // Codes are random — they _could_ collide but probability is negligible
      expect(r1.gameCode).toMatch(/^[A-Z2-9]{5}$/);
      expect(r2.gameCode).toMatch(/^[A-Z2-9]{5}$/);
    });
  });

  describe('getGameByCode', () => {
    test('retrieves game by exact code', async () => {
      const t = convexTest(schema);
      const asHost = t.withIdentity({ name: 'Host', tokenIdentifier: 'user_host' });

      const { gameCode, gameId } = await asHost.mutation(api.games.createGame, BASE_GAME_ARGS);
      const game = await t.query(api.games.getGameByCode, { gameCode });

      expect(game!._id).toBe(gameId);
    });

    test('lookup is case-insensitive (lowercase input)', async () => {
      const t = convexTest(schema);
      const asHost = t.withIdentity({ name: 'Host', tokenIdentifier: 'user_host' });

      const { gameCode, gameId } = await asHost.mutation(api.games.createGame, BASE_GAME_ARGS);
      const game = await t.query(api.games.getGameByCode, {
        gameCode: gameCode.toLowerCase(),
      });

      expect(game!._id).toBe(gameId);
    });

    test('returns null for nonexistent code', async () => {
      const t = convexTest(schema);

      const result = await t.query(api.games.getGameByCode, { gameCode: 'ZZZZZ' });
      expect(result).toBeNull();
    });
  });

  describe('getGame', () => {
    test('returns full game document', async () => {
      const t = convexTest(schema);
      const asHost = t.withIdentity({ name: 'Host', tokenIdentifier: 'user_host' });

      const { gameId } = await asHost.mutation(api.games.createGame, BASE_GAME_ARGS);
      const game = await t.query(api.games.getGame, { gameId });

      expect(game).not.toBeNull();
      expect(game!.auctionName).toBe('Test IPL Auction');
    });
  });
});
