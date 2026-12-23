import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GamePlayer } from "@/components/game-player";
import { LoadError } from "@/components/load-error";
import { Loading } from "@/components/loading";
import { getGame } from "@/lib/data/games";

// params es un dato de la URL: se lee dentro de <Suspense> para no bloquear la navegación.
export default function PlayPage({ params }: PageProps<"/games/[id]/play">) {
  return (
    <Suspense fallback={<Loading />}>
      <Player params={params} />
    </Suspense>
  );
}

async function Player({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = await getGame(id);
  if (!result.ok) return <LoadError />;
  const game = result.data;
  if (!game) notFound();

  return <GamePlayer game={game} />;
}
