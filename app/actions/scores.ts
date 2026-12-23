"use server";

import { revalidatePath } from "next/cache";
import {
  isValidName,
  isValidScore,
  normalizeName,
  type SaveScoreResult,
} from "@/lib/scores";
import { createClient } from "@/lib/supabase/server";

export async function saveScore(
  gameId: string,
  name: string,
  score: number,
): Promise<SaveScoreResult> {
  // Una Server Action se puede llamar con cualquier cosa: se comprueban los tipos.
  if (typeof gameId !== "string" || typeof name !== "string") {
    return { ok: false, reason: "invalid" };
  }
  const playerName = normalizeName(name);
  if (!isValidName(playerName) || !isValidScore(score)) {
    return { ok: false, reason: "invalid" };
  }

  try {
    const supabase = await createClient();
    // La política de la tabla rechaza los juegos que no son `playable`.
    const { error } = await supabase
      .from("scores")
      .insert({ game_id: gameId, player_name: playerName, score });
    if (error) throw error;
  } catch (error) {
    console.error("No se pudo guardar la puntuación en Supabase:", error);
    return { ok: false, reason: "save-failed" };
  }

  revalidatePath("/games");
  revalidatePath(`/games/${gameId}`);
  revalidatePath("/hall-of-fame");
  return { ok: true };
}
