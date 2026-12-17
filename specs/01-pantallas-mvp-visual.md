# SPEC 01 — Pantallas del MVP visual de Arcade Vault

> **Estado:** Implementado
> **Depende de:** —
> **Fecha:** 2026-12-16
> **Objetivo:** Portar a Next.js todas las pantallas de `references/templates/` como réplica visual fiel, con datos simulados y sin ningún juego real.

---

## Alcance

**Dentro:**

- Cinco rutas: biblioteca, detalle de juego, reproductor, acceso y salón de la fama.
- Barra de navegación con panel móvil y pie de página, comunes a todas las rutas.
- Datos simulados de juegos, categorías y puntuaciones, portados de `data.jsx`.
- Búsqueda por nombre y filtro por categoría en la biblioteca.
- Reproductor con simulación completa: puntuación que sube sola, pausa, fin de juego, modal, guardado simulado y reinicio.
- Sesión simulada en memoria: iniciar sesión, jugar como invitado y cerrar sesión.
- Mismos textos, clases CSS y disposición que la plantilla, incluidos los estilos en línea.

**Fuera (para specs futuros):**

- Cualquier juego jugable.
- Autenticación real y registro de cuentas.
- Inicio de sesión con Google o GitHub (los botones se ven, pero no hacen nada).
- Persistencia de usuario o puntuaciones (`localStorage`, base de datos o API).
- Sistema de créditos (`CRÉDITOS · 03` es texto fijo).
- Mejoras de accesibilidad y de diseño respecto a la plantilla.
- Página 404 propia.
- Tests automáticos (no hay framework instalado).

---

## Modelo de datos

`lib/games.ts` porta el contenido de `references/templates/data.jsx` sin cambiar valores.

```ts
export type Category = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";

export interface Game {
  id: string;      // slug usado en la URL, p. ej. "bloque-buster"
  title: string;
  short: string;
  long: string;
  cat: Category;
  cover: string;   // clase CSS, p. ej. "cover-bricks"
  color: "cyan" | "magenta" | "green" | "yellow";
  best: number;
  plays: string;   // ya formateado, p. ej. "12.4K"
}

export interface ScoreRow {
  rank: number;
  name: string;
  score: number;
  date: string;    // "DD/MM/2026"
}

export const GAMES: Game[];                              // los 8 juegos
export const CATS: ("TODOS" | Category)[];
export function seededScores(seed: number, count?: number): ScoreRow[];
```

`components/session-provider.tsx` expone la sesión simulada.

```ts
export interface User {
  name: string;    // en mayúsculas, máximo 10 caracteres
}

export interface Session {
  user: User | null;
  signIn: (name: string) => void;
  signOut: () => void;
}
```

---

## Rutas y archivos

| Ruta                 | Archivo                        | Plantilla de origen |
| -------------------- | ------------------------------ | ------------------- |
| `/`                  | `app/page.tsx`                 | `biblioteca.jsx`    |
| `/juegos/[id]`       | `app/juegos/[id]/page.tsx`     | `detalle.jsx`       |
| `/juegos/[id]/jugar` | `app/juegos/[id]/jugar/page.tsx` | `reproductor.jsx` |
| `/acceso`            | `app/acceso/page.tsx`          | `auth.jsx`          |
| `/salon`             | `app/salon/page.tsx`           | `salon.jsx`         |
| (todas)              | `app/layout.tsx`               | `nav.jsx`, `app.jsx` |

Los componentes compartidos e interactivos van en `components/`.
Las páginas son Server Components y solo lo interactivo lleva `"use client"`.
Los estilos ya están en `app/globals.css`.

---

## Plan de implementación

Antes de escribir código, leer las guías relevantes en `node_modules/next/dist/docs/app/` (lo exige `AGENTS.md`).
La interfaz se construye con `/frontend-design` (lo exige `CLAUDE.md`), limitado a reproducir la plantilla.

1. Crear `lib/games.ts` con tipos, `GAMES`, `CATS` y `seededScores`. Verificar con el chequeo de tipos.
2. Crear `components/session-provider.tsx` y envolver la aplicación con él en `app/layout.tsx`.
3. Crear `components/nav.tsx` y añadir a `app/layout.tsx` la barra, el `<main className="av-main">` y el pie. Quitar el `<main>` de `app/page.tsx`.
4. Crear `components/game-card.tsx` y `components/library.tsx`, y usarlos en `app/page.tsx` con búsqueda y filtros.
5. Crear `app/juegos/[id]/page.tsx` con `generateStaticParams` sobre `GAMES` y `notFound()` para ids desconocidos.
6. Crear `components/game-player.tsx` y su ruta `jugar`, con HUD, pantalla CRT, pausa y contador de puntuación.
7. Añadir al reproductor el modal de fin de juego, el guardado simulado y el reinicio.
8. Crear `components/auth-form.tsx` y `app/acceso/page.tsx`, conectados a la sesión.
9. Crear `components/hall-of-fame.tsx` y `app/salon/page.tsx`, con pestañas, podio, tabla y fila del usuario.

---

## Criterios de aceptación

**Generales**

- [ ] `npm run lint` termina sin errores.
- [ ] `npx next typegen && npx tsc --noEmit` termina sin errores.
- [ ] `npm run build` termina sin errores.
- [ ] Ninguna de las cinco rutas muestra errores ni avisos en la consola del navegador.
- [ ] Cada ruta coincide visualmente con su pantalla en `references/templates/Arcade Vault.html`, en escritorio y a 375 px de ancho.

**Navegación**

- [ ] El enlace "Biblioteca" aparece activo en `/`, en el detalle y en el reproductor.
- [ ] El enlace "Salón de la Fama" aparece activo en `/salon`.
- [ ] En móvil, el botón `≡` abre el panel, y se cierra al elegir un enlace o pulsar el fondo.
- [ ] El botón Atrás del navegador vuelve a la pantalla anterior.

**Biblioteca y detalle**

- [ ] `/` muestra 8 tarjetas.
- [ ] Buscar "ca" muestra solo los títulos que contienen "ca", sin distinguir mayúsculas.
- [ ] El chip "SHOOTER" muestra solo INVASORES y ROCAS.
- [ ] Una búsqueda sin coincidencias muestra "NO HAY RESULTADOS".
- [ ] Pulsar una tarjeta o su botón "JUGAR" abre `/juegos/[id]`.
- [ ] El detalle muestra 10 puntuaciones ordenadas de mayor a menor.
- [ ] `/juegos/no-existe` muestra la página 404.

**Reproductor**

- [ ] La puntuación sube sola al entrar.
- [ ] "PAUSA" detiene la puntuación y muestra "EN PAUSA"; "REANUDAR" la continúa.
- [ ] "FIN" abre el modal con la puntuación final.
- [ ] "GUARDAR PUNTUACIÓN" muestra "PUNTUACIÓN GUARDADA".
- [ ] "JUGAR DE NUEVO" deja puntuación 0, 3 vidas y nivel 01.
- [ ] Salir del reproductor y volver a entrar empieza una partida nueva.

**Sesión y salón**

- [ ] Enviar el formulario de acceso lleva a `/` y muestra el nombre en la barra.
- [ ] Enviar el formulario con el usuario vacío inicia sesión como `PLAYER1`.
- [ ] La pestaña "CREAR CUENTA" añade el campo de correo.
- [ ] "JUGAR COMO INVITADO" lleva a `/` sin sesión.
- [ ] Pulsar el nombre en la barra cierra la sesión.
- [ ] Recargar la página cierra la sesión.
- [ ] El salón muestra 8 pestañas, un podio de 3 y una tabla de 12 filas.
- [ ] La fila "TU MEJOR MARCA" aparece solo con sesión iniciada.

---

## Decisiones

- **Sí:** un solo spec para las cinco pantallas. Comparten datos y navegación, y ninguna tiene lógica de negocio.
- **Sí:** rutas reales de App Router. Dan URLs compartibles y botón Atrás nativo.
- **No:** navegación por estado y hash como en la plantilla.
- **Sí:** `next/link` para navegar. Se conservan las clases para que el aspecto no cambie.
- **Sí:** sesión en memoria mediante un contexto de React.
- **No:** `localStorage`. La persistencia se decidirá en su propio spec.
- **Sí:** réplica fiel, incluidas sus rarezas (la fila del usuario en el salón tiene puesto y fecha inventados).
- **Sí:** el reproductor se reinicia al salir de la ruta. Con `cacheComponents`, React conservaría la partida oculta.
- **Sí:** el nivel se calcula como `1 + Math.floor(score / 2500)`. La plantilla lo incrementa en un efecto y puede contar dos veces el mismo umbral.

---

## Riesgos

| Riesgo | Mitigación |
| ------ | ---------- |
| `cacheComponents` mantiene las rutas montadas pero ocultas. | Limpiar el intervalo en el efecto y reiniciar el estado del reproductor al ocultarse. Ver `guides/preserving-ui-state.md`. |
| Acceder a `params` o a `usePathname` en rutas dinámicas puede romper el build. | Usar `generateStaticParams`; envolver en `<Suspense>` si el build lo pide. |
| El nombre por defecto del reproductor queda obsoleto tras iniciar sesión. | El reinicio al salir vuelve a leer el usuario actual. |

---

## Qué **no** entra en este spec

- Juegos jugables.
- Autenticación real.
- Persistencia de datos.
- Rediseño de la plantilla.

Cada uno, si llega, va en su propio spec.
