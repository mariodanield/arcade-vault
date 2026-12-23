import { Suspense } from "react";
import { HallOfFame } from "@/components/hall-of-fame";
import { LoadError } from "@/components/load-error";
import { Loading } from "@/components/loading";
import { getGames, getLeaderboard } from "@/lib/data/games";
import type { ScoreRow } from "@/lib/games";

export default function HallPage() {
  return (
    <div className="av-hall fade-in">
      <div className="hall-head">
        <h1>SALÓN DE LA FAMA</h1>
        <p className="pixel" style={{ fontSize: 10 }}>LOS NOMBRES QUE NUNCA SE BORRAN DE LA PANTALLA</p>
      </div>

      <Suspense fallback={<Loading />}>
        <Hall />
      </Suspense>
    </div>
  );
}

async function Hall() {
  const games = await getGames();
  if (!games.ok) return <LoadError />;

  // Las pestañas cambian en el navegador: se piden de una vez los juegos con marcas.
  const boards: Record<string, ScoreRow[]> = {};
  const results = await Promise.all(
    games.data
      .filter((g) => g.plays > 0)
      .map(async (g) => [g.id, await getLeaderboard(g.id, 12)] as const),
  );
  for (const [id, board] of results) {
    if (!board.ok) return <LoadError />;
    boards[id] = board.data;
  }

  return <HallOfFame games={games.data} boards={boards} />;
}
