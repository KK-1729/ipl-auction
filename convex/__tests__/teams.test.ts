import { convexTest } from 'convex-test';
import { describe, test, expect } from 'vitest';
import { api } from '../_generated/api';
import schema from '../schema';

const BASE_GAME_ARGS = {
  auctionName: 'Test Auction',
  maxTeams: 3,
  budgetPerTeam: 10000,
  minPlayersPerTeam: 1,
  bidIncrement: 100,
  hostTeamName: 'Host FC',
  hostOwnerName: 'Host Owner',
  hostLogoColor: '#ff0000',
  players: [
    {
      name: 'Player One',
      age: 25,
      role: 'Batsman',
      nationality: 'Indian',
      poolIndex: 0,
      imageInitials: 'P1',
      basePrice: 500,
      stats: {},
    },
  ],
};

async function createGame(t: ReturnType<typeof convexTest>) {
  const asHost = t.withIdentity({ name: 'Host', tokenIdentifier: 'user_host' });
  return asHost.mutation(api.games.createGame, BASE_GAME_ARGS);
}

describe('teams', () => {
  describe('joinGame', () => {
    test('guest can join a waiting game', async () => {
      const t = convexTest(schema);
      const asGuest = t.withIdentity({ name: 'Guest', tokenIdentifier: 'user_guest' });

      const { gameCode, gameId } = await createGame(t);

      const result = await asGuest.mutation(api.teams.joinGame, {
        gameCode,
        teamName: 'Chennai Super Kings',
        ownerName: 'Guest Owner',
        logoColor: '#ffcc00',
      });

      expect(result.teamId).toBeDefined();
      expect(result.gameId).toBe(gameId);
    });

    test('joinGame is idempotent — same user joining twice returns same teamId', async () => {
      const t = convexTest(schema);
      const asGuest = t.withIdentity({ name: 'Guest', tokenIdentifier: 'user_guest' });

      const { gameCode } = await createGame(t);

      const first = await asGuest.mutation(api.teams.joinGame, {
        gameCode, teamName: 'CSK', ownerName: 'Owner', logoColor: '#ff0',
      });
      const second = await asGuest.mutation(api.teams.joinGame, {
        gameCode, teamName: 'CSK Duplicate', ownerName: 'Owner', logoColor: '#ff0',
      });

      expect(first.teamId).toBe(second.teamId);
    });

    test('throws "Game not found" for bad code', async () => {
      const t = convexTest(schema);
      const asGuest = t.withIdentity({ name: 'Guest', tokenIdentifier: 'user_guest' });

      await expect(
        asGuest.mutation(api.teams.joinGame, {
          gameCode: 'XXXXX', teamName: 'Team', ownerName: 'O', logoColor: '#000',
        })
      ).rejects.toThrow('Game not found');
    });

    test('throws "Game is full" when maxTeams is reached', async () => {
      const t = convexTest(schema);
      // maxTeams=3: host already occupies 1 slot
      const { gameCode } = await createGame(t);

      const g1 = t.withIdentity({ name: 'G1', tokenIdentifier: 'user_g1' });
      const g2 = t.withIdentity({ name: 'G2', tokenIdentifier: 'user_g2' });
      const g3 = t.withIdentity({ name: 'G3', tokenIdentifier: 'user_g3' });

      await g1.mutation(api.teams.joinGame, {
        gameCode, teamName: 'T1', ownerName: 'O1', logoColor: '#f00',
      });
      await g2.mutation(api.teams.joinGame, {
        gameCode, teamName: 'T2', ownerName: 'O2', logoColor: '#0f0',
      });

      await expect(
        g3.mutation(api.teams.joinGame, {
          gameCode, teamName: 'T3', ownerName: 'O3', logoColor: '#00f',
        })
      ).rejects.toThrow('Game is full');
    });

    test('throws "Not authenticated" without identity', async () => {
      const t = convexTest(schema);
      const { gameCode } = await createGame(t);

      await expect(
        t.mutation(api.teams.joinGame, {
          gameCode, teamName: 'T', ownerName: 'O', logoColor: '#f00',
        })
      ).rejects.toThrow('Not authenticated');
    });

    test('new team starts with full budget', async () => {
      const t = convexTest(schema);
      const asGuest = t.withIdentity({ name: 'Guest', tokenIdentifier: 'user_guest' });
      const { gameCode, gameId } = await createGame(t);

      const { teamId } = await asGuest.mutation(api.teams.joinGame, {
        gameCode, teamName: 'CSK', ownerName: 'G', logoColor: '#ff0',
      });

      const teams = await t.query(api.teams.getTeams, { gameId });
      const guestTeam = teams.find((t) => t._id === teamId);
      expect(guestTeam!.remainingBudget).toBe(10000);
    });

    test('joined team has isHost=false', async () => {
      const t = convexTest(schema);
      const asGuest = t.withIdentity({ name: 'Guest', tokenIdentifier: 'user_guest' });
      const { gameCode, gameId } = await createGame(t);

      const { teamId } = await asGuest.mutation(api.teams.joinGame, {
        gameCode, teamName: 'CSK', ownerName: 'G', logoColor: '#ff0',
      });

      const teams = await t.query(api.teams.getTeams, { gameId });
      const guestTeam = teams.find((t) => t._id === teamId);
      expect(guestTeam!.isHost).toBe(false);
    });
  });

  describe('getTeams', () => {
    test('returns host team initially', async () => {
      const t = convexTest(schema);
      const { gameId } = await createGame(t);

      const teams = await t.query(api.teams.getTeams, { gameId });
      expect(teams).toHaveLength(1);
    });

    test('count increases after guests join', async () => {
      const t = convexTest(schema);
      const asGuest = t.withIdentity({ name: 'Guest', tokenIdentifier: 'user_guest' });
      const { gameId, gameCode } = await createGame(t);

      await asGuest.mutation(api.teams.joinGame, {
        gameCode, teamName: 'CSK', ownerName: 'G', logoColor: '#ff0',
      });

      const teams = await t.query(api.teams.getTeams, { gameId });
      expect(teams).toHaveLength(2);
    });
  });

  describe('getMyTeam', () => {
    test('host can see their own team', async () => {
      const t = convexTest(schema);
      const asHost = t.withIdentity({ name: 'Host', tokenIdentifier: 'user_host' });
      const { gameId } = await createGame(t);

      const myTeam = await asHost.query(api.teams.getMyTeam, { gameId });

      expect(myTeam).not.toBeNull();
      expect(myTeam!.name).toBe('Host FC');
      expect(myTeam!.isHost).toBe(true);
    });

    test('returns null when user has no team in this game', async () => {
      const t = convexTest(schema);
      const { gameId } = await createGame(t);
      const asStranger = t.withIdentity({ name: 'Stranger', tokenIdentifier: 'user_stranger' });

      const myTeam = await asStranger.query(api.teams.getMyTeam, { gameId });
      expect(myTeam).toBeNull();
    });

    test('returns null when unauthenticated', async () => {
      const t = convexTest(schema);
      const { gameId } = await createGame(t);

      const myTeam = await t.query(api.teams.getMyTeam, { gameId });
      expect(myTeam).toBeNull();
    });
  });
});
