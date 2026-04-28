import { formatAmount } from "./format";

export function BidTicker({ bidHistory, teamName }) {
  return (
    <div className="overflow-hidden rounded-3xl border border-cyan-100 bg-white/90 shadow-[0_16px_40px_rgba(56,189,248,0.10)]">
      <div className="h-1 bg-gradient-to-r from-blue-500 via-cyan-400 to-amber-300" />
      <div className="p-5">
      <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Live Bids</h2>
      </div>
      {bidHistory.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-cyan-100 bg-cyan-50/40 p-4 text-sm text-slate-600">
            No bids yet
          </div>
      ) : (
          <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100 bg-white">
          {bidHistory.map((b) => (
            <div
              key={`${b.ts}-${b.team_id}-${b.amount}`}
                className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
            >
              <div className="min-w-0 truncate font-medium text-slate-800">
                {teamName(b.team_id)}
              </div>
              <div className="shrink-0 rounded-full bg-blue-600 px-2.5 py-0.5 text-xs font-semibold text-white shadow-sm">
                {formatAmount(b.amount)}
              </div>
            </div>
          ))}
        </div>
      )}
      </div>
    </div>
  );
}
