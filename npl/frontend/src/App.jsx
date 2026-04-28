import { useMemo } from "react";

import { PlayerListSidebar } from "./components/PlayerListSidebar";
import { useWebSocket } from "./hooks/useWebSocket";
import { AuctioneerDashboard } from "./pages/AuctioneerDashboard";
import { RoleSelect } from "./pages/RoleSelect";
import { TeamManagerDashboard } from "./pages/TeamManagerDashboard";
import { useStore } from "./store/useStore";

function App() {
  const role = useStore((s) => s.role);
  const teamId = useStore((s) => s.teamId);
  const players = useStore((s) => s.players);
  const currentPlayerId = useStore((s) => s.auction.currentPlayerId);
  const teamName = useStore((s) => s.getTeamName);

  const roleParam = useMemo(() => {
    if (role === "auctioneer") return "auctioneer";
    if (role === "team_manager" && teamId) return `team_manager:${teamId}`;
    return null;
  }, [role, teamId]);

  useWebSocket({ enabled: !!roleParam, roleParam });

  if (!role) {
    return <RoleSelect />;
  }

  return (
    <div className="h-full">
      <header className="sticky top-0 z-10 border-b border-cyan-100 bg-gradient-to-r from-white via-amber-50 to-cyan-50/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div>
            <div className="text-sm font-semibold tracking-tight">NPL Bidding System</div>
            <div className="text-xs text-cyan-700">
              {role === "auctioneer"
                ? "Auctioneer"
                : teamId
                  ? `Team Manager • ${teamName(teamId)}`
                  : "Team Manager"}
            </div>
          </div>
          <div className="hidden text-xs text-slate-500 md:block">
            Live updates via WebSocket
          </div>
        </div>
      </header>

      <div className="mx-auto flex h-[calc(100%-57px)] max-w-6xl gap-4 px-4 py-4">
        <div className="hidden w-80 shrink-0 md:block">
          <PlayerListSidebar
            players={players}
            currentPlayerId={currentPlayerId}
            teamName={teamName}
          />
        </div>

        <main className="min-w-0 flex-1 overflow-auto rounded-3xl border border-cyan-100 bg-white/70 px-4 py-6 shadow-[0_20px_60px_rgba(125,211,252,0.18)] backdrop-blur-sm">
          {role === "auctioneer" ? <AuctioneerDashboard /> : <TeamManagerDashboard />}

          <div className="mt-6 md:hidden">
            <PlayerListSidebar
              players={players}
              currentPlayerId={currentPlayerId}
              teamName={teamName}
            />
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
