import { route } from "@/lib/http";
import { layoutPieces } from "@/lib/layout";
import { matchStones } from "@/lib/match";
import { matchRequest } from "@/lib/requests";
import { loadYard } from "@/lib/yard";

export const POST = route({
  body: matchRequest,
  run: async ({ counters }) => matchStones(await loadYard(), layoutPieces(counters)),
});
