import { formatAmount } from "./format";

export function PlayerCard({ title, player }) {
  return (
    <div className="overflow-hidden rounded-3xl border border-cyan-100 bg-white/90 shadow-[0_16px_40px_rgba(96,165,250,0.12)]">
      <div className="h-1 bg-gradient-to-r from-cyan-400 via-blue-500 to-amber-300" />
      <div className="p-5">
        <div className="mb-2 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        {player?.is_sold ? (
          <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
            SOLD
          </span>
        ) : null}
        </div>

        {!player ? (
          <div className="rounded-2xl border border-dashed border-cyan-100 bg-cyan-50/40 p-4 text-sm text-slate-600">
            No player selected
          </div>
        ) : (
          <div className="space-y-3 text-sm">
            <div className="text-base font-semibold text-slate-900">{player.name}</div>
            <div className="flex flex-wrap gap-3 text-slate-700">
              <div className="rounded-full bg-cyan-50 px-3 py-1">
                Bat: <span className="font-medium text-slate-900">{player.batting_strength}</span>
              </div>
              <div className="rounded-full bg-blue-50 px-3 py-1">
                Bowl: <span className="font-medium text-slate-900">{player.bowling_strength}</span>
              </div>
            </div>
            <div className="text-slate-700">
              Base price: <span className="font-medium text-slate-900">{formatAmount(player.base_price)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
