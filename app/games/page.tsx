import { Suspense } from "react";
import { Library } from "@/components/library";
import { LoadError } from "@/components/load-error";
import { Loading } from "@/components/loading";
import { getGames } from "@/lib/data/games";

export default function Home() {
  return (
    <div className="fade-in">
      <section className="av-hero">
        <h1 className="flicker">ARCADE VAULT</h1>
        <div className="sub">
          INSERTA UNA MONEDA PARA JUGAR <span className="blink">_</span>
        </div>
      </section>
      <Suspense fallback={<Loading />}>
        <Catalog />
      </Suspense>
    </div>
  );
}

async function Catalog() {
  const games = await getGames();
  if (!games.ok) return <LoadError />;

  return <Library games={games.data} />;
}
