import { mutation, query, internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { Id } from "./_generated/dataModel";
import { MutationCtx, QueryCtx } from "./_generated/server";

// ─── Timer constants ──────────────────────────────────────────────────────────

const INITIAL_MS = 8000;      // 8s waiting for 2nd bidder
const FULL_MS = 20000;        // 20s between two active bidders
const FLASH_1_MS = 17000;     // 17s mark → ONCE!
const FLASH_2_MS = 18000;     // 18s mark → TWICE!
const FLASH_3_MS = 19000;     // 19s mark → THRICE!
const SHOW_RESULT_MS = 3000;  // Show sold/unsold for 3s
const IDLE_MS = 30000;        // 30s no bids → unsold

// ─── Internal helper: cancelScheduled ────────────────────────────────────────

async function cancelScheduled(
  ctx: MutationCtx,
  stateId: Id<"auctionStates">,
  skipTimerFnId = false
) {
  const state = await ctx.db.get(stateId);
  if (!state) return;

  // When called from within handleTimerExpiry (skipTimerFnId=true), do NOT cancel
  // timerFnId — it IS the currently-running function. Cancelling yourself causes
  // Convex to roll back the entire transaction, losing the advanceToNextPlayer schedule.
  const fnIds = [
    skipTimerFnId ? null : state.timerFnId,
    state.flash1FnId,
    state.flash2FnId,
    state.flash3FnId,
  ];

  for (const fnId of fnIds) {
    if (fnId) {
      try {
        await ctx.scheduler.cancel(fnId);
      } catch {
        // already ran, ignore
      }
    }
  }

  await ctx.db.patch(stateId, {
    timerFnId: undefined,
    flash1FnId: undefined,
    flash2FnId: undefined,
    flash3FnId: undefined,
    timerDeadline: undefined,
  });
}

// ─── Internal helper: scheduleFullTimer ──────────────────────────────────────

async function scheduleFullTimer(
  ctx: MutationCtx,
  gameId: Id<"games">,
  stateId: Id<"auctionStates">
) {
  const now = Date.now();
  const deadline = now + FULL_MS;

  const flash1FnId = await ctx.scheduler.runAfter(
    FLASH_1_MS,
    internal.auction.setFlash,
    { gameId, text: "ONCE!" }
  );
  const flash2FnId = await ctx.scheduler.runAfter(
    FLASH_2_MS,
    internal.auction.setFlash,
    { gameId, text: "TWICE!" }
  );
  const flash3FnId = await ctx.scheduler.runAfter(
    FLASH_3_MS,
    internal.auction.setFlash,
    { gameId, text: "THRICE!" }
  );
  const timerFnId = await ctx.scheduler.runAfter(
    FULL_MS,
    internal.auction.handleTimerExpiry,
    { gameId, deadline }
  );

  await ctx.db.patch(stateId, {
    timerFnId,
    flash1FnId,
    flash2FnId,
    flash3FnId,
    timerDeadline: deadline,
    timerType: "full",
  });
}

// ─── Internal helper: scheduleInitialTimer ────────────────────────────────────

async function scheduleInitialTimer(
  ctx: MutationCtx,
  gameId: Id<"games">,
  stateId: Id<"auctionStates">
) {
  const now = Date.now();
  const deadline = now + INITIAL_MS;

  const timerFnId = await ctx.scheduler.runAfter(
    INITIAL_MS,
    internal.auction.handleTimerExpiry,
    { gameId, deadline }
  );

  await ctx.db.patch(stateId, {
    timerFnId,
    timerDeadline: deadline,
    timerType: "initial",
  });
}

// ─── Internal helper: scheduleIdleTimer ──────────────────────────────────────

async function scheduleIdleTimer(
  ctx: MutationCtx,
  gameId: Id<"games">,
  stateId: Id<"auctionStates">
) {
  const now = Date.now();
  const deadline = now + IDLE_MS;

  const timerFnId = await ctx.scheduler.runAfter(
    IDLE_MS,
    internal.auction.handleTimerExpiry,
    { gameId, deadline }
  );

  await ctx.db.patch(stateId, {
    timerFnId,
    timerDeadline: deadline,
    timerType: "idle",
  });
}

// ─── Internal helper: markSold ────────────────────────────────────────────────

async function markSold(
  ctx: MutationCtx,
  gameId: Id<"games">,
  stateId: Id<"auctionStates">,
  playerId: Id<"players">,
  teamId: Id<"teams">,
  finalBid: number
) {
  // Cancel timers (skip timerFnId — we're running inside handleTimerExpiry)
  await cancelScheduled(ctx, stateId, true);

  // Update auction state
  await ctx.db.patch(stateId, {
    auctionStatus: "sold",
    soldToTeamId: teamId,
    flashText: undefined,
  });

  // Update player
  await ctx.db.patch(playerId, {
    status: "sold",
    soldToTeamId: teamId,
    soldPrice: finalBid,
  });

  // Update team budget and player count
  const team = await ctx.db.get(teamId);
  if (team) {
    await ctx.db.patch(teamId, {
      remainingBudget: team.remainingBudget - finalBid,
      playerCount: team.playerCount + 1,
    });
  }

  // Schedule advance to next player after 3s
  await ctx.scheduler.runAfter(
    SHOW_RESULT_MS,
    internal.auction.advanceToNextPlayer,
    { gameId }
  );
}

// ─── Internal helper: markUnsold ─────────────────────────────────────────────

async function markUnsold(
  ctx: MutationCtx,
  gameId: Id<"games">,
  stateId: Id<"auctionStates">,
  playerId?: Id<"players">
) {
  // Cancel timers (skip timerFnId — we're running inside handleTimerExpiry)
  await cancelScheduled(ctx, stateId, true);

  // Update auction state
  await ctx.db.patch(stateId, {
    auctionStatus: "unsold",
    flashText: undefined,
  });

  // Update player if provided
  if (playerId) {
    await ctx.db.patch(playerId, { status: "unsold" });
  }

  // Schedule advance after 2s
  await ctx.scheduler.runAfter(
    2000,
    internal.auction.advanceToNextPlayer,
    { gameId }
  );
}

// ─── Queries ──────────────────────────────────────────────────────────────────

export const getAuctionState = query({
  args: { gameId: v.id("games") },
  handler: async (ctx, args) => {
    const state = await ctx.db
      .query("auctionStates")
      .withIndex("by_game", (q) => q.eq("gameId", args.gameId))
      .unique();
    if (!state) return null;

    let currentPlayer = null;
    if (state.currentPlayerId) {
      currentPlayer = await ctx.db.get(state.currentPlayerId);
    }

    let soldToTeam = null;
    if (state.soldToTeamId) {
      soldToTeam = await ctx.db.get(state.soldToTeamId);
    }

    return {
      ...state,
      currentPlayer,
      soldToTeam,
    };
  },
});

export const getSoldPlayers = query({
  args: { gameId: v.id("games") },
  handler: async (ctx, args) => {
    const players = await ctx.db
      .query("players")
      .withIndex("by_game_status", (q) =>
        q.eq("gameId", args.gameId).eq("status", "sold")
      )
      .take(200);

    const result = await Promise.all(
      players.map(async (player) => {
        let soldToTeam = null;
        if (player.soldToTeamId) {
          soldToTeam = await ctx.db.get(player.soldToTeamId);
        }
        return { ...player, soldToTeam };
      })
    );

    return result;
  },
});

export const getUnsoldPlayers = query({
  args: { gameId: v.id("games") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("players")
      .withIndex("by_game_status", (q) =>
        q.eq("gameId", args.gameId).eq("status", "unsold")
      )
      .take(200);
  },
});

export const getBidHistory = query({
  args: {
    gameId: v.id("games"),
    playerId: v.id("players"),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("bidHistory")
      .withIndex("by_game_player", (q) =>
        q.eq("gameId", args.gameId).eq("playerId", args.playerId)
      )
      .take(50);
  },
});

export const getPoolNames = query({
  args: { gameId: v.id("games") },
  handler: async (ctx, args) => {
    const players = await ctx.db
      .query("players")
      .withIndex("by_game", (q) => q.eq("gameId", args.gameId))
      .take(500);

    // Build a map of poolIndex -> first role found (representative)
    const poolRoleMap: Record<number, string> = {};
    for (const p of players) {
      if (!(p.poolIndex in poolRoleMap)) {
        poolRoleMap[p.poolIndex] = p.role;
      }
    }

    return poolRoleMap;
  },
});

// ─── Exported mutations ───────────────────────────────────────────────────────

export const startAuction = mutation({
  args: {
    gameId: v.id("games"),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const game = await ctx.db.get(args.gameId);
    if (!game) throw new Error("Game not found");
    if (game.hostUserId !== identity.tokenIdentifier) throw new Error("Not the host");
    if (game.status !== "waiting") throw new Error("Game already started");

    // Get pool 0 players and shuffle them
    const pool0Players = await ctx.db
      .query("players")
      .withIndex("by_game_pool", (q) =>
        q.eq("gameId", args.gameId).eq("poolIndex", 0)
      )
      .take(500);

    if (pool0Players.length === 0) throw new Error("No players in pool 0");

    // Shuffle: assign random poolOrder
    const shuffled = [...pool0Players].sort(() => Math.random() - 0.5);
    for (let i = 0; i < shuffled.length; i++) {
      await ctx.db.patch(shuffled[i]._id, { poolOrder: i });
    }

    // Mark first player as active
    await ctx.db.patch(shuffled[0]._id, { status: "active" });

    // Update game status
    await ctx.db.patch(args.gameId, { status: "auction", currentPoolIndex: 0 });

    // Create auction state
    const stateId = await ctx.db.insert("auctionStates", {
      gameId: args.gameId,
      currentPlayerId: shuffled[0]._id,
      currentBid: shuffled[0].basePrice,
      activeBidderIds: [],
      waitingBidderIds: [],
      timerType: "idle",
      auctionStatus: "idle",
    });

    // Start idle timer
    await scheduleIdleTimer(ctx, args.gameId, stateId);
  },
});

export const placeBid = mutation({
  args: {
    gameId: v.id("games"),
    teamId: v.id("teams"),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const team = await ctx.db.get(args.teamId);
    if (!team) throw new Error("Team not found");
    if (team.userId !== identity.tokenIdentifier) throw new Error("Not your team");
    if (team.gameId !== args.gameId) throw new Error("Wrong game");

    const game = await ctx.db.get(args.gameId);
    if (!game) throw new Error("Game not found");

    const state = await ctx.db
      .query("auctionStates")
      .withIndex("by_game", (q) => q.eq("gameId", args.gameId))
      .unique();
    if (!state) throw new Error("Auction state not found");

    const { auctionStatus } = state;
    if (
      auctionStatus === "sold" ||
      auctionStatus === "unsold" ||
      auctionStatus === "pool_break" ||
      auctionStatus === "complete"
    ) {
      throw new Error("Cannot bid right now");
    }

    if (!state.currentPlayerId) throw new Error("No current player");

    // First bid starts at base price; subsequent bids add increment.
    const nextBid =
      auctionStatus === "idle"
        ? state.currentBid
        : state.currentBid + game.bidIncrement;

    // Check budget
    if (team.remainingBudget < nextBid) {
      throw new Error("Insufficient budget");
    }

    const stateId = state._id;

    if (auctionStatus === "idle") {
      // First bid: one_bidder, start 8s timer
      await cancelScheduled(ctx, stateId);

      await ctx.db.patch(stateId, {
        auctionStatus: "one_bidder",
        currentBid: nextBid,
        activeBidderIds: [args.teamId],
        lastBidTeamId: args.teamId,
        flashText: undefined,
      });

      await scheduleInitialTimer(ctx, args.gameId, stateId);

      await ctx.db.insert("bidHistory", {
        gameId: args.gameId,
        playerId: state.currentPlayerId,
        teamId: args.teamId,
        teamName: team.name,
        amount: nextBid,
      });
    } else if (auctionStatus === "one_bidder") {
      const isAlreadyBidding = state.activeBidderIds.some(
        (id) => id.toString() === args.teamId.toString()
      );

      if (isAlreadyBidding) {
        // Same team refreshes: increment bid, restart 8s timer
        await cancelScheduled(ctx, stateId);

        await ctx.db.patch(stateId, {
          currentBid: nextBid,
          lastBidTeamId: args.teamId,
        });

        await scheduleInitialTimer(ctx, args.gameId, stateId);

        await ctx.db.insert("bidHistory", {
          gameId: args.gameId,
          playerId: state.currentPlayerId,
          teamId: args.teamId,
          teamName: team.name,
          amount: nextBid,
        });
      } else {
        // Second unique bidder: two_bidders, start 20s timer with flashes
        await cancelScheduled(ctx, stateId);

        const newActive = [...state.activeBidderIds, args.teamId];

        await ctx.db.patch(stateId, {
          auctionStatus: "two_bidders",
          currentBid: nextBid,
          activeBidderIds: newActive,
          waitingBidderIds: state.waitingBidderIds.filter(
            (id) => id.toString() !== args.teamId.toString()
          ),
          lastBidTeamId: args.teamId,
          flashText: undefined,
        });

        await scheduleFullTimer(ctx, args.gameId, stateId);

        await ctx.db.insert("bidHistory", {
          gameId: args.gameId,
          playerId: state.currentPlayerId,
          teamId: args.teamId,
          teamName: team.name,
          amount: nextBid,
        });
      }
    } else if (auctionStatus === "two_bidders") {
      const isActive = state.activeBidderIds.some(
        (id) => id.toString() === args.teamId.toString()
      );
      const isWaiting = state.waitingBidderIds.some(
        (id) => id.toString() === args.teamId.toString()
      );
      const isLastBidder =
        state.lastBidTeamId &&
        state.lastBidTeamId.toString() === args.teamId.toString();

      if (isLastBidder) {
        // Can't bid if you just bid
        throw new Error("You are the current highest bidder");
      }

      if (isActive) {
        // Active bidder raises: restart 20s timer
        await cancelScheduled(ctx, stateId);

        await ctx.db.patch(stateId, {
          currentBid: nextBid,
          lastBidTeamId: args.teamId,
          flashText: undefined,
        });

        await scheduleFullTimer(ctx, args.gameId, stateId);

        await ctx.db.insert("bidHistory", {
          gameId: args.gameId,
          playerId: state.currentPlayerId,
          teamId: args.teamId,
          teamName: team.name,
          amount: nextBid,
        });
      } else if (!isWaiting) {
        // New team wants to enter: add to waiting list
        await ctx.db.patch(stateId, {
          waitingBidderIds: [...state.waitingBidderIds, args.teamId],
        });
      }
    }
  },
});

export const startNextPool = mutation({
  args: {
    gameId: v.id("games"),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const game = await ctx.db.get(args.gameId);
    if (!game) throw new Error("Game not found");
    if (game.hostUserId !== identity.tokenIdentifier) throw new Error("Not the host");
    if (game.status !== "pool_break") throw new Error("Not in pool break");

    const nextPoolIndex = game.currentPoolIndex + 1;

    // Get players in next pool and shuffle
    const nextPoolPlayers = await ctx.db
      .query("players")
      .withIndex("by_game_pool", (q) =>
        q.eq("gameId", args.gameId).eq("poolIndex", nextPoolIndex)
      )
      .take(500);

    if (nextPoolPlayers.length === 0) throw new Error("No players in next pool");

    const shuffled = [...nextPoolPlayers].sort(() => Math.random() - 0.5);
    for (let i = 0; i < shuffled.length; i++) {
      await ctx.db.patch(shuffled[i]._id, { poolOrder: i });
    }

    // Mark first as active
    await ctx.db.patch(shuffled[0]._id, { status: "active" });

    // Update game
    await ctx.db.patch(args.gameId, {
      status: "auction",
      currentPoolIndex: nextPoolIndex,
    });

    // Reset auction state
    const state = await ctx.db
      .query("auctionStates")
      .withIndex("by_game", (q) => q.eq("gameId", args.gameId))
      .unique();
    if (!state) throw new Error("No auction state");

    await cancelScheduled(ctx, state._id);

    await ctx.db.patch(state._id, {
      currentPlayerId: shuffled[0]._id,
      currentBid: shuffled[0].basePrice,
      activeBidderIds: [],
      waitingBidderIds: [],
      lastBidTeamId: undefined,
      auctionStatus: "idle",
      flashText: undefined,
      soldToTeamId: undefined,
      isRevisitingUnsold: false,
    });

    await scheduleIdleTimer(ctx, args.gameId, state._id);
  },
});

export const decideRevisitUnsold = mutation({
  args: {
    gameId: v.id("games"),
    revisit: v.boolean(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const game = await ctx.db.get(args.gameId);
    if (!game) throw new Error("Game not found");
    if (game.hostUserId !== identity.tokenIdentifier) throw new Error("Not the host");

    const state = await ctx.db
      .query("auctionStates")
      .withIndex("by_game", (q) => q.eq("gameId", args.gameId))
      .unique();
    if (!state) throw new Error("No auction state");

    if (!args.revisit) {
      // Mark game completed
      await ctx.db.patch(args.gameId, { status: "completed" });
      await ctx.db.patch(state._id, { auctionStatus: "complete" });
      return;
    }

    // Collect all unsold players
    const unsoldPlayers = await ctx.db
      .query("players")
      .withIndex("by_game_status", (q) =>
        q.eq("gameId", args.gameId).eq("status", "unsold")
      )
      .take(500);

    if (unsoldPlayers.length === 0) {
      await ctx.db.patch(args.gameId, { status: "completed" });
      await ctx.db.patch(state._id, { auctionStatus: "complete" });
      return;
    }

    // Shuffle unsold players and reset their status
    const shuffled = [...unsoldPlayers].sort(() => Math.random() - 0.5);
    for (let i = 0; i < shuffled.length; i++) {
      await ctx.db.patch(shuffled[i]._id, {
        status: i === 0 ? "active" : "pending",
        poolOrder: i,
      });
    }

    // Update game to auction
    await ctx.db.patch(args.gameId, { status: "auction" });

    // Reset auction state
    await cancelScheduled(ctx, state._id);

    await ctx.db.patch(state._id, {
      currentPlayerId: shuffled[0]._id,
      currentBid: shuffled[0].basePrice,
      activeBidderIds: [],
      waitingBidderIds: [],
      lastBidTeamId: undefined,
      auctionStatus: "idle",
      flashText: undefined,
      soldToTeamId: undefined,
      isRevisitingUnsold: true,
    });

    await scheduleIdleTimer(ctx, args.gameId, state._id);
  },
});

// ─── Internal mutations ───────────────────────────────────────────────────────

export const handleTimerExpiry = internalMutation({
  args: {
    gameId: v.id("games"),
    deadline: v.number(),
  },
  handler: async (ctx, args) => {
    const state = await ctx.db
      .query("auctionStates")
      .withIndex("by_game", (q) => q.eq("gameId", args.gameId))
      .unique();
    if (!state) return;

    // Check if this timer was superseded
    if (state.timerDeadline !== args.deadline) return;

    const { auctionStatus } = state;

    if (auctionStatus === "idle") {
      // No bids: unsold
      if (state.currentPlayerId) {
        await markUnsold(ctx, args.gameId, state._id, state.currentPlayerId);
      }
    } else if (auctionStatus === "one_bidder") {
      // Only one bidder: sold to them
      const winnerId =
        state.lastBidTeamId ?? state.activeBidderIds[0] ?? null;
      if (winnerId && state.currentPlayerId) {
        await markSold(
          ctx,
          args.gameId,
          state._id,
          state.currentPlayerId,
          winnerId,
          state.currentBid
        );
      }
    } else if (auctionStatus === "two_bidders") {
      if (state.waitingBidderIds.length > 0) {
        // Replace the non-last-bidder active bidder with the first waiter
        const waiterId = state.waitingBidderIds[0];
        const lastBidder = state.lastBidTeamId;

        // The one to replace is the active bidder who is NOT the last bidder
        const toReplace = state.activeBidderIds.find(
          (id) => id.toString() !== lastBidder?.toString()
        );

        let newActiveBidders = [...state.activeBidderIds];
        if (toReplace) {
          newActiveBidders = newActiveBidders.filter(
            (id) => id.toString() !== toReplace.toString()
          );
        }
        newActiveBidders.push(waiterId);
        newActiveBidders = newActiveBidders.slice(-2);

        const newWaiting = state.waitingBidderIds.slice(1);

        // Cancel current timer (already expired, but clear the IDs)
        await ctx.db.patch(state._id, {
          activeBidderIds: newActiveBidders,
          waitingBidderIds: newWaiting,
          timerFnId: undefined,
          flash1FnId: undefined,
          flash2FnId: undefined,
          flash3FnId: undefined,
          timerDeadline: undefined,
          flashText: undefined,
        });

        await scheduleFullTimer(ctx, args.gameId, state._id);
      } else {
        // No waiters: sold to last bidder
        const winnerId = state.lastBidTeamId;
        if (winnerId && state.currentPlayerId) {
          await markSold(
            ctx,
            args.gameId,
            state._id,
            state.currentPlayerId,
            winnerId,
            state.currentBid
          );
        }
      }
    }
  },
});

export const setFlash = internalMutation({
  args: {
    gameId: v.id("games"),
    text: v.union(v.literal("ONCE!"), v.literal("TWICE!"), v.literal("THRICE!")),
  },
  handler: async (ctx, args) => {
    const state = await ctx.db
      .query("auctionStates")
      .withIndex("by_game", (q) => q.eq("gameId", args.gameId))
      .unique();
    if (!state) return;

    // Only update if still in two_bidders
    if (state.auctionStatus !== "two_bidders") return;

    await ctx.db.patch(state._id, { flashText: args.text });

    // Clear the flash after 1 second
    await ctx.scheduler.runAfter(1000, internal.auction.clearFlash, {
      gameId: args.gameId,
    });
  },
});

export const clearFlash = internalMutation({
  args: {
    gameId: v.id("games"),
  },
  handler: async (ctx, args) => {
    const state = await ctx.db
      .query("auctionStates")
      .withIndex("by_game", (q) => q.eq("gameId", args.gameId))
      .unique();
    if (!state) return;
    await ctx.db.patch(state._id, { flashText: undefined });
  },
});

export const advanceToNextPlayer = internalMutation({
  args: {
    gameId: v.id("games"),
  },
  handler: async (ctx, args) => {
    const game = await ctx.db.get(args.gameId);
    if (!game) return;

    const state = await ctx.db
      .query("auctionStates")
      .withIndex("by_game", (q) => q.eq("gameId", args.gameId))
      .unique();
    if (!state) return;

    const isRevisiting = state.isRevisitingUnsold ?? false;

    // Find next pending player
    let nextPlayer = null;

    if (isRevisiting) {
      // Look across all poolIndices for pending players
      nextPlayer = await ctx.db
        .query("players")
        .withIndex("by_game_status", (q) =>
          q.eq("gameId", args.gameId).eq("status", "pending")
        )
        .first();
    } else {
      // Look in current pool by poolOrder
      const currentPoolIndex = game.currentPoolIndex;
      const pendingInPool = await ctx.db
        .query("players")
        .withIndex("by_game_pool", (q) =>
          q.eq("gameId", args.gameId).eq("poolIndex", currentPoolIndex)
        )
        .take(500);

      const pendingPlayers = pendingInPool
        .filter((p) => p.status === "pending")
        .sort((a, b) => a.poolOrder - b.poolOrder);

      nextPlayer = pendingPlayers[0] ?? null;
    }

    if (nextPlayer) {
      // Mark next player active
      await ctx.db.patch(nextPlayer._id, { status: "active" });

      // Reset auction state
      await ctx.db.patch(state._id, {
        currentPlayerId: nextPlayer._id,
        currentBid: nextPlayer.basePrice,
        activeBidderIds: [],
        waitingBidderIds: [],
        lastBidTeamId: undefined,
        auctionStatus: "idle",
        flashText: undefined,
        soldToTeamId: undefined,
        timerFnId: undefined,
        flash1FnId: undefined,
        flash2FnId: undefined,
        flash3FnId: undefined,
        timerDeadline: undefined,
      });

      await scheduleIdleTimer(ctx, args.gameId, state._id);
    } else {
      // No more pending players in current pool (or revisit)
      if (isRevisiting) {
        // Revisit complete: mark game completed
        await ctx.db.patch(args.gameId, { status: "completed" });
        await ctx.db.patch(state._id, {
          auctionStatus: "complete",
          currentPlayerId: undefined,
          timerFnId: undefined,
          flash1FnId: undefined,
          flash2FnId: undefined,
          flash3FnId: undefined,
          timerDeadline: undefined,
        });
        return;
      }

      // Check if there are more pools
      const nextPoolIndex = game.currentPoolIndex + 1;
      if (nextPoolIndex < game.poolCount) {
        // Pool break: more pools remain
        await ctx.db.patch(args.gameId, { status: "pool_break" });
        await ctx.db.patch(state._id, {
          auctionStatus: "pool_break",
          currentPlayerId: undefined,
          timerFnId: undefined,
          flash1FnId: undefined,
          flash2FnId: undefined,
          flash3FnId: undefined,
          timerDeadline: undefined,
        });
      } else {
        // No more pools: check unsold
        const unsoldCount = await ctx.db
          .query("players")
          .withIndex("by_game_status", (q) =>
            q.eq("gameId", args.gameId).eq("status", "unsold")
          )
          .take(1);

        if (unsoldCount.length > 0) {
          // Has unsold: ask host to revisit
          await ctx.db.patch(args.gameId, { status: "revisiting_unsold" });
          await ctx.db.patch(state._id, {
            auctionStatus: "complete",
            currentPlayerId: undefined,
            timerFnId: undefined,
            flash1FnId: undefined,
            flash2FnId: undefined,
            flash3FnId: undefined,
            timerDeadline: undefined,
          });
        } else {
          // All done
          await ctx.db.patch(args.gameId, { status: "completed" });
          await ctx.db.patch(state._id, {
            auctionStatus: "complete",
            currentPlayerId: undefined,
            timerFnId: undefined,
            flash1FnId: undefined,
            flash2FnId: undefined,
            flash3FnId: undefined,
            timerDeadline: undefined,
          });
        }
      }
    }
  },
});
