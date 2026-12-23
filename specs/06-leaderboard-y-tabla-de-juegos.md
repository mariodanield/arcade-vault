# SPEC 06 — Leaderboard y tabla de juegos

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 04, SPEC 05
> **Fecha:** 2026-12-23
> **Objetivo:** Guardar en Supabase el catálogo de juegos y las puntuaciones reales, y mostrarlos en la plataforma en lugar de los datos inventados.

---

## Por qué existe este spec

El catálogo vive fijo en `lib/games.ts` y todas las puntuaciones son inventadas.
Asteroides ya se juega de verdad, pero su puntuación se pierde al cerrar el modal.
Este spec crea las primeras tablas del proyecto: `games` y `scores`.

---

## Alcance

**Dentro:**

- Supabase CLI (`supabase/`), con el esquema y los datos del catálogo en migraciones versionadas.
- Tabla `games` con los 9 juegos actuales y tabla `scores` vacía, ambas con RLS.
- Catálogo leído de Supabase en la landing, la biblioteca, el detalle, el reproductor y el Salón de la Fama.
- Guardado real de la puntuación de Asteroides desde el modal, con una Server Action.
- Leaderboard real en el Salón de la Fama (top 12) y en el detalle (top 10).
- "Mejor puntuación" y "Partidas" calculadas a partir de `scores`.
- Fila "Tu mejor marca" del Salón con datos reales, buscada por el nombre de la sesión.
- Estados de vacío y de error.

**Fuera (para specs futuros):**

- Autenticación real y cualquier cambio en `/login` o en `components/session-provider.tsx`.
- Anti-trampas, moderación de nombres y límite de envíos.
- Realtime: el leaderboard se actualiza al navegar o recargar.
- Juegos jugables nuevos.
- La sección "Actividad en vivo" de la landing (`RECENT_SCORES` y `TOP_PLAYERS`), que sigue inventada.
- Panel para administrar juegos.
- Paginación o filtros por fecha.
- Tests automáticos (no hay framework instalado).

---

## Modelo de datos

### Tabla `public.games`

| Columna      | Tipo      | Reglas                                      |
| ------------ | --------- | ------------------------------------------- |
| `id`         | `text`    | Clave primaria (`asteroides`, `caida`, …).  |
| `title`      | `text`    | Obligatorio.                                |
| `short`      | `text`    | Obligatorio.                                |
| `long`       | `text`    | Obligatorio.                                |
| `cat`        | `text`    | `ARCADE`, `PUZZLE`, `SHOOTER` o `VERSUS`.   |
| `cover`      | `text`    | Clase CSS de la portada.                    |
| `color`      | `text`    | `cyan`, `magenta`, `green` o `yellow`.      |
| `controls`   | `text`    | Opcional.                                   |
| `playable`   | `boolean` | `true` solo en `asteroides`.                |
| `sort_order` | `integer` | Único. Conserva el orden actual de `GAMES`. |

### Tabla `public.scores`

| Columna       | Tipo          | Reglas                                                              |
| ------------- | ------------- | ------------------------------------------------------------------- |
| `id`          | `bigint`      | Identidad, clave primaria.                                          |
| `game_id`     | `text`        | Obligatorio, referencia `games.id`.                                 |
| `player_name` | `text`        | De 1 a 10 caracteres, sin espacios en los extremos y en mayúsculas. |
| `score`       | `integer`     | Entre 1 y 10.000.000.                                               |
| `created_at`  | `timestamptz` | Por defecto `now()`.                                                |

Índice en `(game_id, score desc, created_at)`.

### Vista `public.game_stats`

Una fila por juego con `game_id`, `best` (máximo, o `null`) y `plays` (número de puntuaciones guardadas).
Se crea con `security_invoker = true`.

### Permisos

| Objeto       | `anon` y `authenticated`                             |
| ------------ | ---------------------------------------------------- |
| `games`      | Solo `select`.                                       |
| `scores`     | `select`, e `insert` solo si el juego es `playable`. |
| `game_stats` | Solo `select`.                                       |

Nadie puede modificar ni borrar desde la aplicación. Los `grant` se escriben en la migración.

### Tipos en la aplicación

```ts
export interface Game {
  id: string;
  title: string;
  short: string;
  long: string;
  cat: Category;
  cover: string;
  color: "cyan" | "magenta" | "green" | "yellow";
  controls?: string;
  playable: boolean;
  best: number | null; // de game_stats
  plays: number; // de game_stats
}

export interface ScoreRow {
  rank: number;
  name: string;
  score: number;
  date: string; // dd/mm/aaaa
}

export type SaveScoreResult =
  { ok: true } | { ok: false; reason: "invalid" | "save-failed" };
```

El orden del ranking es `score` descendente y, en caso de empate, la puntuación más antigua primero.

---

## Rutas y archivos

No hay rutas nuevas.

Archivos nuevos:

- `supabase/config.toml`
- `supabase/migrations/<timestamp>_games_and_scores.sql` (tablas, índice, vista, RLS y permisos)
- `supabase/migrations/<timestamp>_seed_games.sql` (los 9 juegos)
- `lib/supabase/database.types.ts` (tipos generados)
- `lib/data/games.ts` (consultas de servidor: catálogo, juego y leaderboard)
- `lib/scores.ts` (tipos y validación de nombre y puntuación)
- `app/actions/scores.ts` (`saveScore` y `getPlayerBest`)
- `components/load-error.tsx` (aviso de error con botón REINTENTAR)

Archivos modificados:

- `lib/games.ts` (quedan los tipos y `CATS`; desaparecen `GAMES` y `seededScores`)
- `lib/supabase/client.ts` y `lib/supabase/server.ts` (tipo `Database`)
- `app/page.tsx`, `app/games/page.tsx`, `app/games/[id]/page.tsx`, `app/games/[id]/play/page.tsx`, `app/hall-of-fame/page.tsx`
- `components/library.tsx`, `components/game-card.tsx`, `components/hall-of-fame.tsx`, `components/game-player.tsx`
- `app/globals.css` (estados de vacío y error)
- `package.json`, `package-lock.json` y `.env.example`

---

## Comportamiento

**Lectura.** Catálogo y puntuaciones se leen en el servidor, en cada petición, dentro de `<Suspense>` y después de `connection()`. No se usa `use cache`.

**Rutas dinámicas.** Se quita `generateStaticParams` de `/games/[id]` y `/games/[id]/play`: el build no puede depender de la base de datos, y con `cacheComponents` no se admite una lista vacía.

**Juego inexistente.** Un `id` que no está en `games` muestra la página 404 (la respuesta HTTP es 200 con `noindex`, porque llega después de empezar a enviar la página). Un fallo de Supabase muestra el aviso de error, no un 404.

**Error.** Si Supabase no responde o faltan las variables, donde iría el catálogo o el leaderboard se ve "No se pudo cargar" con REINTENTAR. En la landing el fallo afecta solo a la sección de juegos. El detalle técnico va al log del servidor, no a la pantalla.

**Vacío.** Un juego sin puntuaciones muestra "Sin puntuaciones todavía" en el Salón (sin podio ni tabla) y en el detalle. "Mejor puntuación" muestra "—" y "Partidas" muestra 0. Con una o dos puntuaciones, los huecos del podio quedan vacíos.

**Guardado en Asteroides.**

- `saveScore(gameId, name, score)` valida en el servidor, inserta y revalida las páginas que muestran puntuaciones.
- El botón muestra "GUARDANDO…" y queda desactivado: una partida se guarda como mucho una vez.
- Si va bien, aparece "PUNTUACIÓN GUARDADA". Si falla, aparece un mensaje y se puede reintentar.
- Con puntuación 0 o nombre vacío, el botón está desactivado.
- Se puede guardar tanto al perder como al pulsar FIN.

**Juegos simulados.** Su modal se comporta como ahora: el guardado es de mentira y no escribe nada.

**Tu mejor marca.** Con sesión iniciada, el Salón pide la mejor puntuación de ese nombre en la pestaña activa y su puesto. Si no hay ninguna, la fila no se muestra.

---

## Plan de implementación

Antes de escribir código, leer las guías relevantes en `node_modules/next/dist/docs/app/` (lo exige `AGENTS.md`), en especial `getting-started/caching.md`, `guides/preserving-ui-state.md` y la de Server Actions.
Los estados de vacío, error y guardado se diseñan con `/frontend-design` (lo exige `CLAUDE.md`).

1. Instalar la CLI (`npm install -D supabase`), ejecutar `supabase init` y `supabase link`. El inicio de sesión lo hace el usuario (`! npx supabase login`).
2. Escribir las dos migraciones y aplicarlas con `supabase db push`. Verificar tablas, filas y políticas en el proyecto.
3. Generar `lib/supabase/database.types.ts` y tipar los dos clientes. Verificar con el chequeo de tipos.
4. Crear `lib/data/games.ts` y `components/load-error.tsx`. Cambiar landing, biblioteca, detalle y reproductor para leer el catálogo de Supabase, y quitar `generateStaticParams`.
5. Cambiar el leaderboard del detalle y el Salón de la Fama a datos reales, con sus estados de vacío. Eliminar `GAMES` y `seededScores`.
6. Crear `lib/scores.ts` y `saveScore`, y conectarlo al modal de Asteroides con sus estados.
7. Añadir `getPlayerBest` y la fila "Tu mejor marca".

---

## Criterios de aceptación

**Generales**

- [ ] `npm run lint` termina sin errores.
- [ ] `npx next typegen && npx tsc --noEmit` termina sin errores.
- [ ] `npm run build` termina sin errores, también sin las variables de Supabase.

**Base de datos**

- [ ] `games` tiene 9 filas y solo `asteroides` es `playable`.
- [ ] Las dos migraciones están en `supabase/migrations/` y aplicadas en el proyecto.
- [ ] Con la clave publishable, un `insert` en `scores` para un juego no `playable` se rechaza.
- [ ] Se rechazan un nombre de 11 caracteres y una puntuación de 0.
- [ ] Con la clave publishable no se puede modificar ni borrar ninguna fila.
- [ ] Los avisos de seguridad de Supabase no señalan nada en estos objetos.

**Catálogo**

- [ ] `/games` muestra las 9 tarjetas en el mismo orden que antes y la landing las 6 primeras.
- [ ] El buscador y los chips de categoría funcionan igual que antes.
- [ ] Cambiar un título en `games` se ve al recargar, sin volver a construir.
- [ ] `/games/no-existe` muestra la página 404.
- [ ] Sin las variables de Supabase, `/games` muestra el aviso de error con REINTENTAR.

**Puntuaciones**

- [ ] Guardar una partida de Asteroides crea una fila en `scores` con ese nombre y puntuación.
- [ ] La puntuación guardada aparece en el Salón y en el detalle al navegar allí.
- [ ] Dos partidas con el mismo nombre ocupan dos puestos.
- [ ] El Salón muestra como máximo 12 filas y el detalle 10, ordenadas de mayor a menor.
- [ ] "Mejor puntuación" y "Partidas" de ASTEROIDES reflejan lo guardado.
- [ ] Un juego sin puntuaciones muestra "Sin puntuaciones todavía", "—" y 0.
- [ ] No se puede guardar dos veces la misma partida.
- [ ] Si el guardado falla, se ve el mensaje y se puede reintentar.
- [ ] Terminar una partida de un juego simulado no crea ninguna fila.
- [ ] Con sesión y marcas guardadas, "Tu mejor marca" muestra la puntuación y el puesto correctos.
- [ ] Con sesión y sin marcas en esa pestaña, la fila no aparece.
- [ ] No queda ninguna referencia a `seededScores` ni a `GAMES`.

---

## Decisiones

- **Sí:** el catálogo vive en Supabase. **No:** una copia de respaldo en el código, que daría dos fuentes que mantener.
- **Sí:** cualquiera puede guardar con un nombre. La autenticación va en su propio spec.
- **Sí:** solo `asteroides` guarda, y lo garantiza la base de datos con `playable`.
- **No:** sembrar puntuaciones ficticias. El leaderboard empieza vacío.
- **Sí:** todas las partidas cuentan, como en un arcade clásico. **No:** una fila por nombre.
- **Sí:** Server Action para guardar, con los mismos límites repetidos en la base de datos.
- **Sí:** "Mejor" y "Partidas" reales. **No:** columnas con los valores inventados.
- **Sí:** Supabase CLI con migraciones SQL en el repositorio.
- **Sí:** leer en cada petición. El cacheo se decidirá si hace falta.
- **Sí:** los juegos simulados conservan su guardado falso.
- **Sí:** el Salón y el detalle existentes. **No:** una página nueva de leaderboard.

---

## Riesgos

| Riesgo                                                                                  | Mitigación                                                               |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Sin autenticación, se pueden falsear puntuaciones y nombres, incluso llamando a la API. | Se acepta. Los checks y RLS limitan el formato; la auth va en otro spec. |
| Envíos masivos llenan `scores`.                                                         | Se acepta por ahora. Se borra desde el panel de Supabase.                |
| Las páginas ya no se prerenderizan con datos y dependen de Supabase.                    | Shell estático con `<Suspense>` y aviso de error.                        |
| `cacheComponents` mantiene rutas ocultas con datos antiguos.                            | `saveScore` revalida; comprobarlo navegando desde el modal.              |
| `supabase db push` modifica el proyecto remoto.                                         | Las migraciones solo crean objetos nuevos; hoy no hay ninguna tabla.     |
| SPEC 01 y SPEC 05 describen datos simulados y rutas generadas en el build.              | Este spec los sustituye.                                                 |

---

## Qué **no** entra en este spec

- Autenticación.
- Anti-trampas y moderación.
- Realtime.
- Actividad en vivo de la landing.
- Otros juegos jugables.

Cada uno, si llega, va en su propio spec.
