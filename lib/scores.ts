// Límites de una puntuación. La base de datos repite los mismos checks.
export const MAX_NAME = 10;
export const MAX_SCORE = 10_000_000;

export type SaveScoreResult =
  { ok: true } | { ok: false; reason: "invalid" | "save-failed" };

export function normalizeName(name: string): string {
  return name.trim().toUpperCase();
}

/** Espera un nombre ya normalizado. */
export function isValidName(name: string): boolean {
  // Se cuentan caracteres, como char_length en Postgres, no unidades UTF-16.
  const length = [...name].length;
  return length >= 1 && length <= MAX_NAME;
}

export function isValidScore(score: number): boolean {
  return Number.isInteger(score) && score >= 1 && score <= MAX_SCORE;
}
