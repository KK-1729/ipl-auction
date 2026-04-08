import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// ─── helpers ─────────────────────────────────────────────────────────────────

function generateGameCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

// ─── createGame ──────────────────────────────────────────────────────────────

export const createGame = mutation({
  args: {
    auctionName: v.string(),
    maxTeams: v.number(),
    budgetPerTeam: v.number(),
    minPlayersPerTeam: v.number(),
    bidIncrement: v.number(),
    hostTeamName: v.string(),
    hostOwnerName: v.string(),
    hostLogoColor: v.string(),
    players: v.array(
      v.object({
        name: v.string(),
        age: v.number(),
        role: v.string(),
        nationality: v.string(),
        poolIndex: v.number(),
        imageInitials: v.string(),
        basePrice: v.number(),
        stats: v.object({
          matches: v.optional(v.number()),
          runs: v.optional(v.number()),
          average: v.optional(v.number()),
          strikeRate: v.optional(v.number()),
          hundreds: v.optional(v.number()),
          fifties: v.optional(v.number()),
          wickets: v.optional(v.number()),
          economy: v.optional(v.number()),
          bowlingAverage: v.optional(v.number()),
          bestFigures: v.optional(v.string()),
        }),
      })
    ),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const userId = identity.tokenIdentifier;

    // Generate unique game code
    let gameCode = generateGameCode();
    let attempts = 0;
    while (attempts < 10) {
      const existing = await ctx.db
        .query("games")
        .withIndex("by_code", (q) => q.eq("gameCode", gameCode))
        .unique();
      if (!existing) break;
      gameCode = generateGameCode();
      attempts++;
    }

    const poolIndices = new Set(args.players.map((p) => p.poolIndex));
    const poolCount = poolIndices.size;

    const gameId = await ctx.db.insert("games", {
      gameCode,
      auctionName: args.auctionName,
      maxTeams: args.maxTeams,
      budgetPerTeam: args.budgetPerTeam,
      minPlayersPerTeam: args.minPlayersPerTeam,
      bidIncrement: args.bidIncrement,
      status: "waiting",
      currentPoolIndex: 0,
      hostUserId: userId,
      poolCount,
    });

    // Insert all players
    for (const player of args.players) {
      await ctx.db.insert("players", {
        gameId,
        name: player.name,
        age: player.age,
        role: player.role,
        nationality: player.nationality,
        poolIndex: player.poolIndex,
        poolOrder: 0,
        imageInitials: player.imageInitials,
        basePrice: player.basePrice,
        stats: player.stats,
        status: "pending",
      });
    }

    // Create host team
    const teamId = await ctx.db.insert("teams", {
      gameId,
      userId,
      name: args.hostTeamName,
      ownerName: args.hostOwnerName,
      logoColor: args.hostLogoColor,
      remainingBudget: args.budgetPerTeam,
      isHost: true,
      playerCount: 0,
    });

    return { gameId, gameCode, teamId };
  },
});

// ─── getGameByCode ────────────────────────────────────────────────────────────

export const getGameByCode = query({
  args: { gameCode: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("games")
      .withIndex("by_code", (q) => q.eq("gameCode", args.gameCode.toUpperCase()))
      .unique();
  },
});

// ─── getGame ──────────────────────────────────────────────────────────────────

export const getGame = query({
  args: { gameId: v.id("games") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.gameId);
  },
});
