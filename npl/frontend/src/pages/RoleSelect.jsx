import { useEffect, useMemo, useState } from "react";

import { useAuction } from "../hooks/useAuction";
import { useStore } from "../store/useStore";

export function RoleSelect() {
  const { bootstrap, loading, error } = useAuction();
  const teams = useStore((s) => s.teams);
  const setRole = useStore((s) => s.setRole);

  const [selectedTeamId, setSelectedTeamId] = useState("");

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const teamOptions = useMemo(() => teams.slice().sort((a, b) => a.id - b.id), [teams]);

  return (
    <div className="mx-auto flex min-h-full max-w-3xl items-center px-4 py-10">
      <div className="w-full">
        <div className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight">NPL Bidding System</h1>
          <div className="mt-2 text-sm text-slate-600">Select a role to continue</div>
        </div>

        {error ? (
          <div className="mb-6 rounded-lg border border-slate-200 bg-white p-4 text-sm">
            <div className="font-medium">Couldn’t load initial data</div>
            <div className="mt-1 text-slate-600">{error}</div>
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2">
          <button
            type="button"
            className="group rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-slate-300 hover:shadow"
            onClick={() => setRole("auctioneer", null)}
            disabled={loading}
          >
            <div className="text-lg font-semibold">Auctioneer</div>
            <div className="mt-1 text-sm text-slate-600">
              Start auctions, accept/reject bids
            </div>
          </button>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-lg font-semibold">Team Manager</div>
            <div className="mt-1 text-sm text-slate-600">Pick your team and place bids</div>

            <label className="mt-4 block text-sm font-medium">Team</label>
            <select
              className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-cyan-300 focus:ring-4 focus:ring-cyan-100"
              value={selectedTeamId}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              disabled={loading}
            >
              <option value="">Select a team…</option>
              {teamOptions.map((t) => (
                <option key={t.id} value={String(t.id)}>
                  {t.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="mt-4 w-full rounded-lg border border-blue-600 bg-blue-600 px-3 py-2 text-sm font-medium text-white shadow-sm transition hover:border-blue-700 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              onClick={() => setRole("team_manager", Number(selectedTeamId))}
              disabled={loading || !selectedTeamId}
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
