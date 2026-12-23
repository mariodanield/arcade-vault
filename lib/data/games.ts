import { connection } from "next/server";
import type { Category, Game, ScoreRow } from "@/lib/games";
import { createClient } from "@/lib/supabase/server";

// Consultas de servidor. Se leen en cada petición: quien las llame debe estar
// dentro de <Suspense>.

export type Loaded<T> = { ok: true; data: T } | { ok: false };

/** Catálogo completo, con la mejor puntuación y las partidas de cada juego. */
export async function getGames(): Promise<Loaded<Game[]>> {
  // Fuera del try: Next corta aquí el prerender y eso no es un fallo.
  await connection();
  try {
    const supabase = await createClient();
    const [games, stats] = await Promise.all([
      supabase.from("games").select("*").order("sort_order"),
      supabase.from("game_stats").select("*"),
    ]);
    if (games.error) throw games.error;
    if (stats.error) throw stats.error;

    const byId = new Map(stats.data.map((s) => [s.game_id, s]));
    return {
      ok: true,
      data: games.data.map((g) => ({
        id: g.id,
        title: g.title,
        short: g.short,
        long: g.long,
        // La base de datos limita los valores con un check.
        cat: g.cat as Category,
        color: g.color as Game["color"],
        cover: g.cover,
        controls: g.controls ?? undefined,
        playable: g.playable,
        best: byId.get(g.id)?.best ?? null,
        plays: byId.get(g.id)?.plays ?? 0,
      })),
    };
  } catch (error) {
    console.error("No se pudo leer el catálogo de Supabase:", error);
    return { ok: false };
  }
}

/** Un juego por su id. `data` es `null` si no existe. */
export async function getGame(id: string): Promise<Loaded<Game | null>> {
  const games = await getGames();
  if (!games.ok) return games;
  return { ok: true, data: games.data.find((g) => g.id === id) ?? null };
}

const DATE = new Intl.DateTimeFormat("es-ES", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/** Las mejores puntuaciones de un juego. A igualdad, gana la más antigua. */
export async function getLeaderboard(gameId: string, limit: number): Promise<Loaded<ScoreRow[]>> {
  await connection();
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("scores")
      .select("player_name, score, created_at")
      .eq("game_id", gameId)
      .order("score", { ascending: false })
      .order("created_at")
      .limit(limit);
    if (error) throw error;

    return {
      ok: true,
      data: data.map((r, i) => ({
        rank: i + 1,
        name: r.player_name,
        score: r.score,
        date: DATE.format(new Date(r.created_at)),
      })),
    };
  } catch (error) {
    console.error("No se pudieron leer las puntuaciones de Supabase:", error);
    return { ok: false };
  }
}

/**
 * Mejor marca de un nombre en un juego, con su puesto en el ranking completo.
 * `data` es `null` si ese nombre no tiene ninguna.
 */
export async function getPlayerRow(gameId: string, name: string): Promise<Loaded<ScoreRow | null>> {
  await connection();
  try {
    const supabase = await createClient();
    const best = await supabase
      .from("scores")
      .select("score, created_at")
      .eq("game_id", gameId)
      .eq("player_name", name)
      .order("score", { ascending: false })
      .order("created_at")
      .limit(1)
      .maybeSingle();
    if (best.error) throw best.error;
    if (!best.data) return { ok: true, data: null };

    // Por delante van las mayores y, a igualdad, las más antiguas.
    const { score, created_at } = best.data;
    const ahead = await supabase
      .from("scores")
      .select("*", { count: "exact", head: true })
      .eq("game_id", gameId)
      .or(`score.gt.${score},and(score.eq.${score},created_at.lt."${created_at}")`);
    if (ahead.error) throw ahead.error;

    return {
      ok: true,
      data: { rank: (ahead.count ?? 0) + 1, name, score, date: DATE.format(new Date(created_at)) },
    };
  } catch (error) {
    console.error("No se pudo leer la mejor marca en Supabase:", error);
    return { ok: false };
  }
}
