import { useMemo, useState } from "react";

import { PlayerCard } from "../components/PlayerCard";
import { TeamRoster } from "../components/TeamRoster";
import { formatAmount } from "../components/format";
import { useAuction } from "../hooks/useAuction";
import { useStore } from "../store/useStore";

export function TeamManagerDashboard() {
  const { placeBid } = useAuction();

  const players = useStore((s) => s.players);
  const auction = useStore((s) => s.auction);
  const team = useStore((s) => s.getSelectedTeam());
  const teamName = useStore((s) => s.getTeamName);

  const [amount, setAmount] = useState("");
  const [actionError, setActionError] = useState(null);

  const currentPlayer = useMemo(() => {
    return players.find((p) => p.id === auction.currentPlayerId) ?? null;
  }, [players, auction.currentPlayerId]);

  const canBid = !!team && auction.status === "active" && !!auction.currentPlayerId;

  const minNextBid = useMemo(() => {
    if (!canBid) return null;
    if (auction.highestBid !== null && auction.highestBid !== undefined) {
      return Number(auction.highestBid) + 1;
    }
    if (currentPlayer?.base_price) return Number(currentPlayer.base_price);
    return 1;
  }, [auction.highestBid, canBid, currentPlayer?.base_price]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Team Manager Dashboard</h1>
        </div>
        <div className="text-sm text-slate-600">
          {team ? (
            <>
              <span className="font-medium">{team.name}</span> • Budget: {formatAmount(team.budget_remaining)}
            </>
          ) : (
            "No team selected"
          )}
        </div>
      </div>

      {actionError ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-sm text-amber-900 shadow-sm">
          <div className="font-medium">Bid failed</div>
          <div className="mt-1 text-amber-800">{actionError}</div>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <PlayerCard title="Current Player" player={currentPlayer} />

        <div className="overflow-hidden rounded-3xl border border-blue-100 bg-white/90 shadow-[0_16px_40px_rgba(59,130,246,0.10)]">
          <div className="h-1 bg-gradient-to-r from-blue-500 via-cyan-400 to-amber-300" />
          <div className="p-5">
          <h2 className="text-lg font-semibold text-slate-900">Place Bid</h2>
          <div className="mb-3 space-y-1 text-sm text-slate-700">
            <div>
              Auction status: <span className="font-medium">{auction.status}</span>
            </div>
            <div>
              Current highest: <span className="font-medium">{formatAmount(auction.highestBid)}</span>
              {auction.highestBidderTeamId ? (
                <>
                  {" "}by <span className="font-medium">{teamName(auction.highestBidderTeamId)}</span>
                </>
              ) : null}
            </div>
            {minNextBid !== null ? (
              <div>
                Minimum next bid: <span className="font-medium">{formatAmount(minNextBid)}</span>
              </div>
            ) : null}
          </div>

          <div className="mt-4 flex gap-2">
            <input
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-cyan-300 focus:ring-4 focus:ring-cyan-100"
              type="number"
              min={minNextBid ?? 1}
              placeholder={minNextBid ? `Bid amount (min ${minNextBid})` : "Bid amount"}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={!canBid}
            />
            <button
              type="button"
              className="rounded-lg border border-blue-600 bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:border-blue-700 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!canBid || !amount}
              onClick={async () => {
                setActionError(null);
                try {
                  await placeBid(team.id, Number(amount));
                  setAmount("");
                } catch (e) {
                  setActionError(e?.response?.data?.detail || e?.message || "Bid failed");
                }
              }}
            >
              Bid
            </button>
          </div>
          </div>
        </div>

        <TeamRoster players={team?.players ?? []} />
      </div>
    </div>
  );
}
