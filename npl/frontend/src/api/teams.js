import { http } from "./client";

export async function fetchTeams() {
  const resp = await http.get("/teams");
  return resp.data;
}
