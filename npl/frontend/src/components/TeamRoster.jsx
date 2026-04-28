export function TeamRoster({ players }) {
  return (
    <div className="overflow-hidden rounded-3xl border border-cyan-100 bg-white/90 shadow-[0_16px_40px_rgba(96,165,250,0.10)]">
      <div className="h-1 bg-gradient-to-r from-cyan-400 via-blue-500 to-amber-300" />
      <div className="p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">My Roster</h2>
      </div>
      {players.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-cyan-100 bg-cyan-50/40 p-4 text-sm text-slate-600">
          No players yet
        </div>
      ) : (
        <div className="space-y-2 text-sm">
          {players.map((p) => (
            <div key={p.id} className="rounded-2xl border border-slate-100 bg-white px-3 py-2 shadow-sm">
              <div className="truncate font-medium text-slate-800">{p.name}</div>
            </div>
          ))}
        </div>
      )}
      </div>
    </div>
  );
}
