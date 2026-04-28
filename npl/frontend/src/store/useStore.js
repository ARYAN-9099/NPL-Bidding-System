import { create } from "zustand";

function upsertRosterPlayer(roster, player) {
  const idx = roster.findIndex((p) => p.id === player.id);
  if (idx >= 0) {
    const next = roster.slice();
    next[idx] = { ...roster[idx], ...player };
    return next;
  }
  return [player, ...roster];
}

export const useStore = create((set, get) => ({
  token: localStorage.getItem("token") || null,
  role: localStorage.getItem("role") || null, // 'auctioneer' | 'team_manager'
  teamId: localStorage.getItem("teamId") ? Number(localStorage.getItem("teamId")) : null,
  
  setToken: (token, role, teamId = null) => {
    if (token) {
      localStorage.setItem("token", token);
      localStorage.setItem("role", role);
      if (teamId) localStorage.setItem("teamId", String(teamId));
      else localStorage.removeItem("teamId");
    } else {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      localStorage.removeItem("teamId");
    }
    set({ token, role, teamId });
  },

  players: [],
  teams: [],

  auction: {
    status: "idle",
    currentPlayerId: null,
    highestBid: null,
    highestBidderTeamId: null,
    bidHistory: [],
  },

  setPlayers: (players) => set({ players }),
  setTeams: (teams) => set({ teams }),

  applyAuctionState: (state) =>
    set((s) => ({
      auction: {
        ...s.auction,
        status: state.status ?? s.auction.status,
        currentPlayerId:
          state.current_player_id === undefined
            ? s.auction.currentPlayerId
            : state.current_player_id,
        highestBid:
          state.highest_bid === undefined ? s.auction.highestBid : state.highest_bid,
        highestBidderTeamId:
          state.highest_bidder_team_id === undefined
            ? s.auction.highestBidderTeamId
            : state.highest_bidder_team_id,
      },
    })),

  clearBidHistory: () =>
    set((s) => ({ auction: { ...s.auction, bidHistory: [] } })),

  applyWsEvent: (event, payload) => {
    const now = Date.now();

    if (event === "AUCTION_STATE") {
      set((s) => {
        const next = {
          ...s.auction,
          status: payload.status ?? s.auction.status,
          currentPlayerId: payload.current_player_id ?? null,
          highestBid: payload.highest_bid ?? null,
          highestBidderTeamId: payload.highest_bidder_team_id ?? null,
        };

        if (!next.currentPlayerId) {
          next.highestBid = null;
          next.highestBidderTeamId = null;
        }

        return { auction: next };
      });
      return;
    }

    if (event === "AUCTION_STARTED") {
      set((s) => ({
        auction: {
          ...s.auction,
          status: "active",
          currentPlayerId: payload.player?.id ?? null,
          highestBid: null,
          highestBidderTeamId: null,
          bidHistory: [],
        },
      }));
      return;
    }

    if (event === "BID_PLACED") {
      set((s) => ({
        auction: {
          ...s.auction,
          highestBid: payload.amount ?? s.auction.highestBid,
          highestBidderTeamId: payload.team_id ?? s.auction.highestBidderTeamId,
          bidHistory: [
            {
              team_id: payload.team_id,
              amount: payload.amount,
              player_id: payload.player_id,
              ts: now,
            },
            ...s.auction.bidHistory,
          ].slice(0, 50),
        },
      }));
      return;
    }

    if (event === "BID_ACCEPTED") {
      const { player_id, team_id, final_price } = payload;
      set((s) => {
        const players = s.players.map((p) =>
          p.id === player_id ? { ...p, is_sold: true, team_id } : p
        );

        const soldPlayer = players.find((p) => p.id === player_id) ?? {
          id: player_id,
          name: `Player ${player_id}`,
          is_sold: true,
          team_id,
        };

        const teams = s.teams.map((t) => {
          if (t.id !== team_id) return t;
          const nextBudget =
            typeof final_price === "number"
              ? Math.max(0, (t.budget_remaining ?? 0) - final_price)
              : t.budget_remaining;
          const nextRoster = upsertRosterPlayer(t.players ?? [], soldPlayer);
          return { ...t, budget_remaining: nextBudget, players: nextRoster };
        });

        return {
          players,
          teams,
          auction: {
            ...s.auction,
            status: "idle",
            currentPlayerId: null,
            highestBid: null,
            highestBidderTeamId: null,
            bidHistory: [],
          },
        };
      });
      return;
    }

    if (event === "BID_REJECTED") {
      set((s) => ({
        auction: {
          ...s.auction,
          status: "idle",
          currentPlayerId: null,
          highestBid: null,
          highestBidderTeamId: null,
          bidHistory: [],
        },
      }));
    }
  },

  getTeamName: (teamId) => {
    const t = get().teams.find((x) => x.id === teamId);
    return t?.name ?? `Team ${teamId}`;
  },

  getSelectedTeam: () => {
    const { teamId, teams } = get();
    return teams.find((t) => t.id === teamId) ?? null;
  },
}));
