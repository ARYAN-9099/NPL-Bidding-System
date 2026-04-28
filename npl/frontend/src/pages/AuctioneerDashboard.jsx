import { useMemo, useState } from "react";

import { BidTicker } from "../components/BidTicker";
import { PlayerCard } from "../components/PlayerCard";
import { useAuction } from "../hooks/useAuction";
import { useStore } from "../store/useStore";

export function AuctioneerDashboard() {
  const { startAuction, acceptBid, rejectBid } = useAuction();

  const players = useStore((s) => s.players);
  const auction = useStore((s) => s.auction);
  const teams = useStore((s) => s.teams);
  const teamName = useStore((s) => s.getTeamName);

  const [startPlayerId, setStartPlayerId] = useState("");
  const [actionError, setActionError] = useState(null);

  const currentPlayer = useMemo(() => {
    return players.find((p) => p.id === auction.currentPlayerId) ?? null;
  }, [players, auction.currentPlayerId]);

  const unsoldPlayers = useMemo(() => {
    return players.filter((p) => !p.is_sold);
  }, [players]);

  const canAcceptReject = auction.status === "active" && !!auction.highestBid;
  const canStart = auction.status !== "active" && !!startPlayerId;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Auctioneer Dashboard</h1>
        </div>
        <div className="text-sm text-slate-600">Teams: {teams.length}</div>
      </div>

      {actionError ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-sm text-amber-900 shadow-sm">
          <div className="font-medium">Action failed</div>
          <div className="mt-1 text-amber-800">{actionError}</div>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <PlayerCard title="Current Player" player={currentPlayer} />

        <div className="overflow-hidden rounded-3xl border border-blue-100 bg-white/90 shadow-[0_16px_40px_rgba(59,130,246,0.10)]">
          <div className="h-1 bg-gradient-to-r from-blue-500 via-cyan-400 to-amber-300" />
          <div className="p-5">
          <h2 className="text-lg font-semibold text-slate-900">Controls</h2>

          <div className="mt-4">
            <label className="block text-sm font-medium text-slate-700">Start auction for</label>
            <div className="mt-2 flex gap-2">
              <select
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-cyan-300 focus:ring-4 focus:ring-cyan-100"
                value={startPlayerId}
                onChange={(e) => setStartPlayerId(e.target.value)}
                disabled={auction.status === "active"}
              >
                <option value="">Select an unsold player…</option>
                {unsoldPlayers.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="rounded-lg border border-blue-600 bg-blue-600 px-3 py-2 text-sm font-medium text-white shadow-sm transition hover:border-blue-700 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!canStart}
                onClick={async () => {
                  setActionError(null);
                  try {
                    await startAuction(Number(startPlayerId));
                  } catch (e) {
                    setActionError(e?.response?.data?.detail || e?.message || "Start failed");
                  }
                }}
              >
                Start
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              className="w-full rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-2 text-sm font-medium text-cyan-900 shadow-sm transition hover:bg-cyan-100 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!canAcceptReject}
              onClick={async () => {
                setActionError(null);
                try {
                  await acceptBid();
                } catch (e) {
                  setActionError(e?.response?.data?.detail || e?.message || "Accept failed");
                }
              }}
            >
              Accept
            </button>
            <button
              type="button"
              className="w-full rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900 shadow-sm transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={auction.status !== "active"}
              onClick={async () => {
                setActionError(null);
                try {
                  await rejectBid();
                } catch (e) {
                  setActionError(e?.response?.data?.detail || e?.message || "Reject failed");
                }
              }}
            >
              Reject
            </button>
          </div>
          </div>
        </div>

        <BidTicker bidHistory={auction.bidHistory} teamName={teamName} />

        <div className="overflow-hidden rounded-3xl border border-cyan-100 bg-white/90 shadow-[0_16px_40px_rgba(96,165,250,0.10)]">
          <div className="h-1 bg-gradient-to-r from-cyan-400 via-blue-500 to-amber-300" />
          <div className="p-5">
          <h2 className="text-lg font-semibold text-slate-900">Current Highest</h2>
          <div className="mt-3 grid gap-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Status</span>
              <span className="rounded-full border border-cyan-200 bg-cyan-50 px-2 py-0.5 text-xs font-medium text-cyan-800">
                {auction.status}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Highest bid</span>
              <span className="font-semibold">{auction.highestBid ?? "—"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Highest bidder</span>
              <span className="font-medium">
                {auction.highestBidderTeamId ? teamName(auction.highestBidderTeamId) : "—"}
              </span>
            </div>
          </div>
          </div>
        </div>
      </div>
    </div>
  );
}
