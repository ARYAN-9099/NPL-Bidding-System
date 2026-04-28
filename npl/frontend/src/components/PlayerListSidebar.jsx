export function PlayerListSidebar({ players, currentPlayerId, teamName }) {
  return (
    <aside className="h-full overflow-auto rounded-3xl border border-cyan-100 bg-gradient-to-b from-white via-cyan-50/50 to-amber-50/70 p-4 shadow-[0_20px_60px_rgba(125,211,252,0.18)]">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold text-slate-900">Players</div>
          <div className="text-xs text-slate-500">Auction list</div>
        </div>
      </div>

      <div className="space-y-2">
        {players.map((p) => {
          const isOnAuction = currentPlayerId && p.id === currentPlayerId;
          const sold = !!p.is_sold;
          return (
            <div
              key={p.id}
              className={[
                "rounded-2xl border px-3 py-2 text-sm shadow-sm transition",
                isOnAuction
                  ? "border-cyan-200 bg-gradient-to-r from-cyan-50 to-white shadow-cyan-100/40"
                  : "border-slate-100 bg-white/90",
                sold ? "opacity-70" : "",
              ].join(" ")}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 truncate font-medium text-slate-800">{p.name}</div>
                {isOnAuction ? (
                  <span className="shrink-0 rounded-full bg-cyan-600 px-2 py-0.5 text-[11px] font-semibold text-white shadow-sm">
                    ON AUCTION
                  </span>
                ) : null}
              </div>
              {sold ? (
                <div className="mt-1 text-xs text-slate-600">
                  SOLD • <span className="font-medium">{teamName(p.team_id)}</span>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
