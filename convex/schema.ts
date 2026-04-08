import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  games: defineTable({
    gameCode: v.string(),
    auctionName: v.string(),
    maxTeams: v.number(),
    budgetPerTeam: v.number(),
    minPlayersPerTeam: v.number(),
    bidIncrement: v.number(),
    status: v.union(
      v.literal("waiting"),
      v.literal("auction"),
      v.literal("pool_break"),
      v.literal("revisiting_unsold"),
      v.literal("completed"),
    ),
    currentPoolIndex: v.number(),
    hostUserId: v.string(),   // Clerk tokenIdentifier
    poolCount: v.number(),
  }).index("by_code", ["gameCode"]),

  teams: defineTable({
    gameId: v.id("games"),
    userId: v.string(),       // Clerk tokenIdentifier
    name: v.string(),
    ownerName: v.string(),
    logoStorageId: v.optional(v.id("_storage")),
    logoColor: v.string(),
    remainingBudget: v.number(),
    isHost: v.boolean(),
    playerCount: v.number(),
  })
    .index("by_game", ["gameId"])
    .index("by_user_game", ["userId", "gameId"]),

  players: defineTable({
    gameId: v.id("games"),
    name: v.string(),
    age: v.number(),
    role: v.string(),
    nationality: v.string(),
    poolIndex: v.number(),
    poolOrder: v.number(),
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
    status: v.union(
      v.literal("pending"),
      v.literal("active"),
      v.literal("sold"),
      v.literal("unsold"),
    ),
    soldToTeamId: v.optional(v.id("teams")),
    soldPrice: v.optional(v.number()),
  })
    .index("by_game", ["gameId"])
    .index("by_game_pool", ["gameId", "poolIndex"])
    .index("by_game_pool_order", ["gameId", "poolIndex", "poolOrder"])
    .index("by_game_status", ["gameId", "status"]),

  auctionStates: defineTable({
    gameId: v.id("games"),
    currentPlayerId: v.optional(v.id("players")),
    currentBid: v.number(),
    activeBidderIds: v.array(v.id("teams")),
    waitingBidderIds: v.array(v.id("teams")),
    lastBidTeamId: v.optional(v.id("teams")),
    timerDeadline: v.optional(v.number()),
    timerType: v.union(v.literal("initial"), v.literal("full"), v.literal("idle")),
    auctionStatus: v.union(
      v.literal("idle"),
      v.literal("one_bidder"),
      v.literal("two_bidders"),
      v.literal("sold"),
      v.literal("unsold"),
      v.literal("pool_break"),
      v.literal("complete"),
    ),
    flashText: v.optional(v.union(
      v.literal("ONCE!"),
      v.literal("TWICE!"),
      v.literal("THRICE!"),
    )),
    soldToTeamId: v.optional(v.id("teams")),
    timerFnId: v.optional(v.id("_scheduled_functions")),
    flash1FnId: v.optional(v.id("_scheduled_functions")),
    flash2FnId: v.optional(v.id("_scheduled_functions")),
    flash3FnId: v.optional(v.id("_scheduled_functions")),
    isRevisitingUnsold: v.optional(v.boolean()),
  }).index("by_game", ["gameId"]),

  bidHistory: defineTable({
    gameId: v.id("games"),
    playerId: v.id("players"),
    teamId: v.id("teams"),
    teamName: v.string(),
    amount: v.number(),
  }).index("by_game_player", ["gameId", "playerId"]),
});
