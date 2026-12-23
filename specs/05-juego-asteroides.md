# SPEC 05 — Juego Asteroides

> **Estado:** Implementado
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-23
> **Objetivo:** Añadir al catálogo un juego nuevo, Asteroides (`asteroides`), portando `references/started-games/02-asteroids` para jugarlo de verdad en `/games/asteroides/play`.

---

## Por qué existe este spec

La plataforma no tiene todavía ningún juego jugable: el reproductor es una simulación.
Asteroides es el primero, y fija cómo se conecta un juego en canvas con el HUD, la pausa y el modal de fin de juego.

Asteroides es un juego distinto de ROCAS. ROCAS sigue en el catálogo, simulado y sin cambios.

---

## Alcance

**Dentro:**

- Noveno juego del catálogo, con id `asteroides`, al final de `GAMES`.
- Portada nueva `cover-asteroides`, hecha en CSS.
- Motor del juego en TypeScript, portado de `game.js` con las mismas mecánicas y constantes.
- Power-up de disparo triple ("3x").
- Colores neón de la plataforma con un brillo suave.
- HUD, pausa, botón FIN y modal de fin de juego de la plataforma.
- Pausa con botón, con `P` o `Escape`, y automática al ocultar la pestaña o perder el foco.
- Aviso de que hace falta teclado en dispositivos táctiles.

**Fuera (para specs futuros):**

- Puntuaciones reales: guardado, ranking y Supabase. El botón de guardar sigue siendo simulado.
- Controles táctiles y mando.
- Sonido y música.
- OVNIs u otras mecánicas que no estén en `game.js`.
- Convertir ROCAS u otro juego del catálogo en jugable.
- Un sistema genérico de motores para varios juegos.
- Tests automáticos (no hay framework instalado).

---

## Modelo de datos

No hay tablas ni persistencia.

Entrada nueva en `lib/games.ts`:

| Campo      | Valor                                                                                                                                                        |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `id`       | `asteroides`                                                                                                                                                 |
| `title`    | `ASTEROIDES`                                                                                                                                                 |
| `short`    | `Sobrevive a la lluvia de asteroides.`                                                                                                                       |
| `long`     | `Gira, propulsa y dispara en un espacio sin bordes. Cada roca grande se parte en dos más rápidas. Atrapa el disparo triple y limpia el sector para avanzar.` |
| `cat`      | `SHOOTER`                                                                                                                                                    |
| `cover`    | `cover-asteroides`                                                                                                                                           |
| `color`    | `cyan`                                                                                                                                                       |
| `best`     | `36500` (simulado)                                                                                                                                           |
| `plays`    | `1.2K` (simulado)                                                                                                                                            |
| `controls` | `TECLADO`                                                                                                                                                    |

`Game` gana un campo opcional `controls?: string`. El detalle muestra ese valor, y `TECLADO / TÁCTIL` si no existe.

Contrato del motor, en `lib/asteroides/engine.ts`:

```ts
export interface AsteroidsSnapshot {
  score: number;
  lives: number;
  level: number;
  tripleShot: number; // segundos restantes, redondeados a una décima; 0 si no está activo
  over: boolean;
}

export interface AsteroidsHandlers {
  onChange: (snapshot: AsteroidsSnapshot) => void; // solo cuando cambia algún valor
  onPauseToggle: () => void; // tecla P o Escape
}

export interface AsteroidsGame {
  setPaused: (paused: boolean) => void;
  restart: () => void;
  destroy: () => void; // cancela el bucle y quita todos los listeners
}

export function createAsteroids(
  canvas: HTMLCanvasElement,
  handlers: AsteroidsHandlers,
): AsteroidsGame;
```

Todo el estado de la partida vive dentro de `createAsteroids`. El motor no tiene variables globales ni importa React.

---

## Rutas y archivos

La ruta `/games/asteroides` y `/games/asteroides/play` salen de `generateStaticParams`, sin archivos nuevos en `app/`.

Archivos nuevos:

- `lib/asteroides/engine.ts` (motor: clases, física, dibujo, entrada y bucle)
- `components/asteroides-screen.tsx` (canvas que crea y destruye el motor)

Archivos modificados:

- `lib/games.ts` (entrada nueva y campo `controls`)
- `components/game-player.tsx` (usa el juego real cuando `game.id === "asteroides"`)
- `app/games/[id]/page.tsx` (etiqueta de controles)
- `app/globals.css` (portada, canvas y aviso táctil)

---

## Comportamiento

**Mecánicas.** Iguales a `game.js`: física, constantes, puntos (20, 50 y 100), 3 vidas, 3 segundos de invencibilidad, 2 segundos de espera al morir, envolvimiento de bordes, `dt` máximo de 50 ms y 3 + nivel asteroides desde el nivel 2.
El power-up aparece como mucho una vez por nivel, dura 5 segundos y desaparece a los 12 si no se recoge.

**Lo que no se porta del canvas.** `drawHUD`, `drawLifeIcon`, `drawOverlay` y el reinicio con `Espacio` en la pantalla de fin de juego. De eso se ocupa la plataforma.

**Pantalla.** El canvas mantiene un sistema de coordenadas de 800×600 y se escala por CSS al ancho de `.crt-screen`, que ya es 4:3.

**Altura.** El marco CRT de Asteroides limita su ancho según el alto de la ventana, con un mínimo de 420 px, para que la pantalla se vea entera. Los demás juegos no cambian.

**Colores.**

| Elemento   | Color                |
| ---------- | -------------------- |
| Nave       | `#00f5ff` (cian)     |
| Asteroides | `#ff006e` (magenta)  |
| Balas      | `#f5ff00` (amarillo) |
| Power-up   | `#00ff88` (verde)    |
| Llama      | `#ff8200` (naranja)  |
| Partículas | Blanco               |

**Controles.** `←` `→` rotan, `↑` propulsa, `Espacio` dispara, `P` o `Escape` pausan y reanudan.

**Teclado y página.**

- Mientras se juega, las flechas y `Espacio` no desplazan la página ni activan el botón que tenga el foco.
- Con la partida en pausa o terminada, el teclado funciona como en cualquier página. Se puede escribir en el campo de iniciales.

**Pausa.** El juego queda congelado y visible bajo el rótulo "EN PAUSA". Al reanudar no hay salto de tiempo ni teclas que sigan pulsadas. Volver a la pestaña no reanuda solo.

**HUD.** Puntuación, vidas y nivel salen del motor. Mientras el disparo triple está activo aparece además "3X" con los segundos restantes.

**Fin de juego.** El modal se abre al perder la última vida o al pulsar FIN, con la puntuación de la partida. "JUGAR DE NUEVO" empieza de cero.

**Otros juegos.** Los ocho juegos restantes conservan la simulación actual, sin cambios visibles.

---

## Plan de implementación

Antes de escribir código, leer las guías relevantes en `node_modules/next/dist/docs/app/` (lo exige `AGENTS.md`), en especial `guides/preserving-ui-state.md`.
La portada, el aviso táctil y cualquier otro elemento visual se diseñan con `/frontend-design` (lo exige `CLAUDE.md`).

1. Añadir `controls` y la entrada `asteroides` a `lib/games.ts`, la clase `cover-asteroides` a `app/globals.css` y la etiqueta de controles al detalle. El juego aparece en el catálogo y todavía se reproduce simulado.
2. Crear `lib/asteroides/engine.ts` portando `game.js` a TypeScript estricto, con el contrato anterior, sin HUD propio y con los colores neón. Verificar con el chequeo de tipos.
3. Crear `components/asteroides-screen.tsx`, que llama a `createAsteroids` en un efecto y a `destroy` en su limpieza. Montarlo en `components/game-player.tsx` para `asteroides`, en lugar de la arena simulada.
4. Conectar `onChange` con el HUD y el modal. Para `asteroides` no corre el contador simulado, y "JUGAR DE NUEVO" llama a `restart`.
5. Conectar la pausa: botón, `P`, `Escape`, `visibilitychange` y `blur`.
6. Añadir el aviso de teclado para `(pointer: coarse)`, debajo de la pantalla y solo en `asteroides`.

---

## Criterios de aceptación

**Generales**

- [ ] `npm run lint` termina sin errores.
- [ ] `npx next typegen && npx tsc --noEmit` termina sin errores.
- [ ] `npm run build` termina sin errores.
- [ ] Jugar una partida completa no deja errores ni avisos en la consola.

**Catálogo**

- [ ] `/games` muestra 9 tarjetas y la de ASTEROIDES tiene una portada distinta de la de ROCAS.
- [ ] El chip "SHOOTER" muestra INVASORES, ROCAS y ASTEROIDES.
- [ ] El salón de la fama muestra una pestaña ASTEROIDES.
- [ ] `/games/asteroides` muestra la etiqueta "TECLADO".
- [ ] La landing muestra las mismas 6 tarjetas que antes.

**Juego**

- [ ] `/games/asteroides/play` empieza con 4 asteroides grandes, puntuación 0, 3 vidas y nivel 01.
- [ ] `←`, `→`, `↑` y `Espacio` rotan, propulsan y disparan sin desplazar la página.
- [ ] Destruir un asteroide grande, mediano y pequeño suma 20, 50 y 100 puntos.
- [ ] Los asteroides grandes y medianos se parten en dos.
- [ ] La nave, las balas y los asteroides reaparecen por el borde opuesto.
- [ ] Chocar resta una vida y la nave reaparece parpadeando.
- [ ] Recoger el power-up dispara tres balas durante 5 segundos y el HUD muestra la cuenta atrás.
- [ ] Limpiar la pantalla sube de nivel.
- [ ] El canvas no dibuja marcador, vidas, nivel ni "GAME OVER".
- [ ] A 375 px de ancho el juego se ve entero, sin desbordar.

- [ ] En una ventana de 1280×900, la pantalla de Asteroides se ve entera sin desplazar la página.

**Pausa y fin**

- [ ] El botón PAUSA, `P` y `Escape` congelan y reanudan la partida.
- [ ] Cambiar de pestaña pausa la partida, y al volver sigue en pausa.
- [ ] Perder la tercera vida abre el modal con la puntuación final.
- [ ] FIN abre el modal y detiene la partida.
- [ ] Se puede escribir en el campo de iniciales, incluidos espacios y la letra `P`.
- [ ] "JUGAR DE NUEVO" deja puntuación 0, 3 vidas y nivel 01.

**Limpieza y resto**

- [ ] Al salir del reproductor, las flechas y `Espacio` vuelven a desplazar la página.
- [ ] Salir y volver a entrar empieza una partida nueva, a la velocidad normal.
- [ ] En un dispositivo táctil se ve el aviso de teclado.
- [ ] `/games/rocas/play` se comporta igual que antes.

---

## Decisiones

- **Sí:** juego nuevo `asteroides`. No sustituye ni renombra ROCAS.
- **Sí:** HUD y modal de la plataforma. El canvas solo dibuja el juego.
- **Sí:** puntuación simulada. Las puntuaciones reales necesitan tabla y RLS, y van en su spec.
- **Sí:** solo teclado, con aviso en táctil.
- **Sí:** colores neón. Las formas y la física no cambian.
- **Sí:** portar el power-up, aunque el README del juego no lo mencione.
- **Sí:** pausa con tecla y al perder el foco. El original no tenía pausa.
- **Sí:** motor en TypeScript separado de React. El bucle no debe provocar un renderizado por fotograma.
- **No:** cargar `game.js` tal cual con `<script>` o en un `iframe`. Usa variables globales y listeners que no se pueden desmontar.
- **No:** interfaz genérica para motores. Se decidirá al portar el segundo juego.
- **Sí:** al final de `GAMES`, para no cambiar la landing ni la pestaña inicial del salón.

---

## Riesgos

| Riesgo                                                                       | Mitigación                                                                              |
| ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `cacheComponents` mantiene la ruta oculta y el bucle o los listeners siguen. | `destroy` en la limpieza del efecto, y el reinicio por `key` que ya tiene `GamePlayer`. |
| El efecto se ejecuta dos veces en desarrollo y quedan dos bucles.            | `destroy` cancela el `requestAnimationFrame` y quita cada listener.                     |
| El brillo (`shadowBlur`) baja los fotogramas con muchas partículas.          | No aplicarlo a las partículas.                                                          |
| `blur` pausa al hacer clic fuera de la ventana.                              | Se acepta: reanudar es un clic o una tecla.                                             |
| SPEC 01 habla de 8 juegos y de dos resultados en "SHOOTER".                  | Este spec los sustituye por 9 y tres.                                                   |

---

## Qué **no** entra en este spec

- Puntuaciones reales.
- Controles táctiles.
- Sonido.
- Otros juegos jugables.

Cada uno, si llega, va en su propio spec.
