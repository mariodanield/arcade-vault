"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getPlayerBest } from "@/app/actions/scores";
import { useSession } from "@/components/session-provider";
import type { Game, ScoreRow } from "@/lib/games";

interface Props {
  games: Game[];
  boards: Record<string, ScoreRow[]>; // sin entrada: juego sin puntuaciones
}

export function HallOfFame({ games, boards }: Props) {
  const [tab, setTab] = useState(games[0]?.id);
  const game = games.find((g) => g.id === tab) ?? games[0];
  const rows = (game && boards[game.id]) ?? [];
  const you = usePlayerBest(rows.length ? game?.id : undefined, boards);

  return (
    <>
      <div className="hall-tabs">
        {games.map((g) => (
          <button key={g.id} className={"chip" + (game?.id === g.id ? " active" : "")} onClick={() => setTab(g.id)}>
            {g.title}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <div className="load-state empty">
          <div className="load-title">Sin puntuaciones todavía</div>
          {game?.playable ? (
            <>
              <p>El primer puesto está libre. Juega una partida y deja tu nombre.</p>
              <Link href={`/games/${game.id}/play`} className="btn yellow">JUGAR A {game.title}</Link>
            </>
          ) : (
            <p>Este juego aún no guarda puntuaciones.</p>
          )}
        </div>
      ) : (
        <>
          <div className="podium">
            <PodiumSlot place="silver" rank={2} row={rows[1]} />
            <PodiumSlot place="gold" rank={1} row={rows[0]} />
            <PodiumSlot place="bronze" rank={3} row={rows[2]} />
          </div>

          <div className="hall-table">
            <div className="th">
              <div>RANGO</div>
              <div>JUGADOR</div>
              <div>PUNTUACIÓN</div>
              <div>FECHA</div>
            </div>
            {rows.map((r, i) => (
              <div
                key={r.rank}
                className={"tr" + (i === 0 ? " top1" : i === 1 ? " top2" : i === 2 ? " top3" : "")}
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <div className="rk">#{String(r.rank).padStart(2, "0")}</div>
                <div className="pl">{r.name}</div>
                <div className="sc">{r.score.toLocaleString("es-ES")}</div>
                <div className="dt">{r.date}</div>
              </div>
            ))}
            {you && (
              <>
                <div className="tr you-label">▸ TU MEJOR MARCA EN {game.title}</div>
                <div className="tr you" style={{ animationDelay: `${rows.length * 50 + 50}ms` }}>
                  <div className="rk" style={{ color: "var(--yellow)" }}>#{String(you.rank).padStart(2, "0")}</div>
                  <div className="pl" style={{ color: "var(--yellow)" }}>{you.name}</div>
                  <div className="sc" style={{ color: "var(--yellow)", textShadow: "0 0 6px rgba(245,255,0,0.5)" }}>
                    {you.score.toLocaleString("es-ES")}
                  </div>
                  <div className="dt">{you.date}</div>
                </div>
              </>
            )}
          </div>
        </>
      )}

      <div style={{ textAlign: "center", marginTop: 32 }}>
        <Link href="/games" className="btn lg">VOLVER A LA BIBLIOTECA</Link>
      </div>
    </>
  );
}

// Marca del jugador con sesión en la pestaña activa. Se vuelve a pedir cuando
// llegan rankings nuevos del servidor.
function usePlayerBest(gameId: string | undefined, boards: Props["boards"]) {
  const { user } = useSession();
  const name = user?.name;
  const key = gameId && name ? `${gameId}:${name}` : null;
  const [best, setBest] = useState<{ key: string; row: ScoreRow | null } | null>(null);

  useEffect(() => {
    if (!gameId || !name) return;
    let stale = false;
    getPlayerBest(gameId, name)
      .then((row) => {
        if (!stale) setBest({ key: `${gameId}:${name}`, row });
      })
      .catch(() => {
        if (!stale) setBest(null);
      });
    return () => {
      stale = true;
    };
  }, [gameId, name, boards]);

  // La respuesta de otra pestaña o de otro jugador no se enseña.
  return best && best.key === key ? best.row : null;
}

// Sin `row` el hueco conserva su puesto en el podio, vacío.
function PodiumSlot({ place, rank, row }: { place: "gold" | "silver" | "bronze"; rank: number; row?: ScoreRow }) {
  const gold = place === "gold";
  return (
    <div className={"podium-slot " + place + (row ? "" : " vacant")}>
      {gold && (
        <div className="pixel" style={{ fontSize: 9, color: "var(--gold)", letterSpacing: "0.18em" }}>CAMPEÓN</div>
      )}
      <div className="rank-num" style={gold ? { fontSize: 36, marginTop: 4 } : undefined}>
        {String(rank).padStart(2, "0")}
      </div>
      <div className="name">{row?.name ?? "—"}</div>
      <div className="score" style={gold ? { fontSize: 20 } : undefined}>
        {row?.score.toLocaleString("es-ES") ?? "—"}
      </div>
      <div className="date">{row?.date ?? "LIBRE"}</div>
    </div>
  );
}
