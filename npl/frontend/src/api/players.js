import { http } from "./client";

export async function fetchPlayers() {
  const resp = await http.get("/players");
  return resp.data;
}
