import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// ─── joinGame ─────────────────────────────────────────────────────────────────

export const joinGame = mutation({
  args: {
    gameCode: v.string(),
    teamName: v.string(),
    ownerName: v.string(),
    logoColor: v.string(),
    logoStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const userId = identity.tokenIdentifier;

    const game = await ctx.db
      .query("games")
      .withIndex("by_code", (q) => q.eq("gameCode", args.gameCode.toUpperCase()))
      .unique();
    if (!game) throw new Error("Game not found");
    if (game.status !== "waiting") throw new Error("Game has already started");

    // Return existing team if user already joined
    const existing = await ctx.db
      .query("teams")
      .withIndex("by_user_game", (q) => q.eq("userId", userId).eq("gameId", game._id))
      .unique();
    if (existing) return { teamId: existing._id, gameId: game._id };

    // Check capacity
    const currentTeams = await ctx.db
      .query("teams")
      .withIndex("by_game", (q) => q.eq("gameId", game._id))
      .take(20);
    if (currentTeams.length >= game.maxTeams) throw new Error("Game is full");

    const teamId = await ctx.db.insert("teams", {
      gameId: game._id,
      userId,
      name: args.teamName,
      ownerName: args.ownerName,
      logoColor: args.logoColor,
      logoStorageId: args.logoStorageId,
      remainingBudget: game.budgetPerTeam,
      isHost: false,
      playerCount: 0,
    });

    return { teamId, gameId: game._id };
  },
});

// ─── getTeams ─────────────────────────────────────────────────────────────────

export const getTeams = query({
  args: { gameId: v.id("games") },
  handler: async (ctx, args) => {
    const teams = await ctx.db
      .query("teams")
      .withIndex("by_game", (q) => q.eq("gameId", args.gameId))
      .take(20);

    return Promise.all(
      teams.map(async (team) => ({
        ...team,
        logoUrl: team.logoStorageId
          ? await ctx.storage.getUrl(team.logoStorageId)
          : null,
      }))
    );
  },
});

// ─── getMyTeam ────────────────────────────────────────────────────────────────

export const getMyTeam = query({
  args: { gameId: v.id("games") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const team = await ctx.db
      .query("teams")
      .withIndex("by_user_game", (q) =>
        q.eq("userId", identity.tokenIdentifier).eq("gameId", args.gameId)
      )
      .unique();
    if (!team) return null;

    return {
      ...team,
      logoUrl: team.logoStorageId
        ? await ctx.storage.getUrl(team.logoStorageId)
        : null,
    };
  },
});

// ─── generateLogoUploadUrl ────────────────────────────────────────────────────

export const generateLogoUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    return await ctx.storage.generateUploadUrl();
  },
});
