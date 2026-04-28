import { http } from "./client";

export async function fetchAuctionCurrent() {
  const resp = await http.get("/auction/current");
  return resp.data;
}

export async function startAuction(playerId) {
  const resp = await http.post(
    "/auction/start",
    { player_id: playerId },
    { headers: { "X-Role": "auctioneer" } }
  );
  return resp.data;
}

export async function placeBid(teamId, amount) {
  const resp = await http.post("/auction/bid", { team_id: teamId, amount });
  return resp.data;
}

export async function acceptBid() {
  const resp = await http.post(
    "/auction/accept",
    {},
    { headers: { "X-Role": "auctioneer" } }
  );
  return resp.data;
}

export async function rejectBid() {
  const resp = await http.post(
    "/auction/reject",
    {},
    { headers: { "X-Role": "auctioneer" } }
  );
  return resp.data;
}
