import { useCallback, useState } from "react";

import {
  acceptBid,
  fetchAuctionCurrent,
  placeBid,
  rejectBid,
  startAuction,
} from "../api/auction";
import { fetchPlayers } from "../api/players";
import { fetchTeams } from "../api/teams";
import { useStore } from "../store/useStore";

export function useAuction() {
  const setPlayers = useStore((s) => s.setPlayers);
  const setTeams = useStore((s) => s.setTeams);
  const applyAuctionState = useStore((s) => s.applyAuctionState);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const bootstrap = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [players, teams] = await Promise.all([fetchPlayers(), fetchTeams()]);
      setPlayers(players);
      setTeams(teams);

      try {
        const state = await fetchAuctionCurrent();
        applyAuctionState(state);
      } catch {
        applyAuctionState({ status: "idle", current_player_id: null });
      }
    } catch (e) {
      setError(e?.message || "Failed to load initial data");
    } finally {
      setLoading(false);
    }
  }, [applyAuctionState, setPlayers, setTeams]);

  const doStartAuction = useCallback(
    async (playerId) => {
      const state = await startAuction(playerId);
      applyAuctionState(state);
      return state;
    },
    [applyAuctionState]
  );

  const doPlaceBid = useCallback(
    async (teamId, amount) => {
      const state = await placeBid(teamId, amount);
      applyAuctionState(state);
      return state;
    },
    [applyAuctionState]
  );

  const doAcceptBid = useCallback(async () => {
    const result = await acceptBid();
    await bootstrap();
    return result;
  }, [bootstrap]);

  const doRejectBid = useCallback(async () => {
    const result = await rejectBid();
    await bootstrap();
    return result;
  }, [bootstrap]);

  return {
    loading,
    error,
    bootstrap,
    startAuction: doStartAuction,
    placeBid: doPlaceBid,
    acceptBid: doAcceptBid,
    rejectBid: doRejectBid,
  };
}
