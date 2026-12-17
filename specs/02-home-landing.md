# SPEC 02 — Página home (landing) y rutas en inglés

> **Estado:** Implementado
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-17
> **Objetivo:** Crear la página home en `/` como réplica visual fiel de `references/templates/home-about/`, mover la biblioteca a `/games` y renombrar al inglés el resto de rutas que están en castellano.

---

## Alcance

**Dentro:**

- Página home en `/` con las secciones de `home.jsx`: hero, "¿POR QUÉ ARCADE VAULT?", "JUEGOS DISPONIBLES AHORA", estadísticas, "ACTIVIDAD EN VIVO", "PRECIOS" y llamada final.
- Siluetas pixel flotantes del hero e iconos pixel de las tarjetas de características.
- Animación de entrada de las secciones al hacerse visibles (`useReveal` de la plantilla).
- Biblioteca (con su hero actual, búsqueda y filtros) movida de `/` a `/games`.
- Renombrado de rutas: `/juegos` → `/games`, `/juegos/[id]` → `/games/[id]`, `/juegos/[id]/jugar` → `/games/[id]/play`, `/acceso` → `/login`, `/salon` → `/hall-of-fame`.
- Actualización de todos los enlaces internos, de `router.push` y de la lógica de enlace activo de la barra.
- Enlace "Inicio" en la barra y en el panel móvil. El logo lleva a `/`.
- Estilos de la home portados de la plantilla a `app/globals.css`.
- Textos, clases CSS, estilos en línea y datos fijos idénticos a la plantilla.

**Fuera (para specs futuros):**

- Página "Acerca de" y su enlace en la barra (`about.jsx`).
- Datos reales o derivados: actividad, top de jugadores y estadísticas son texto fijo.
- Tema alternativo (`Theme variants`) y mando (`GAMEPAD`) de `styles.css`.
- Registro real de cuentas, planes de pago o cualquier lógica de precios.
- Traducir al inglés los textos visibles (la interfaz sigue en castellano; solo cambian las URLs).
- Mejoras de accesibilidad o de diseño respecto a la plantilla.
- Redirecciones desde las rutas antiguas (`/juegos`, `/acceso`, `/salon` darán 404).
- Tests automáticos (no hay framework instalado).

---

## Modelo de datos

La home no introduce tipos de dominio nuevos. Reutiliza `GAMES` de `lib/games.ts` (SPEC 01) para las 6 miniaturas.

El contenido fijo de la plantilla va en `lib/home-content.ts`, portado sin cambiar valores.

```ts
type Neon = "cyan" | "magenta" | "green" | "yellow";

export interface Feature { icon: "GAMEPAD" | "FREE" | "TROPHY" | "ROCKET"; title: string; desc: string; color: Neon }
export interface Stat { n: string; unit: string; sub: string }
export interface RecentScore { player: string; game: string; score: number; when: string; color: Neon }
export interface TopPlayer { rank: number; player: string; score: number }
export interface Faq { q: string; a: string }

export const FEATURES: Feature[];        // 4
export const STATS: Stat[];              // 3
export const RECENT_SCORES: RecentScore[]; // 7
export const TOP_PLAYERS: TopPlayer[];   // 5
export const PRICE_FEATURES: string[];   // 6
export const FAQ: Faq[];                 // 3
```

Convenciones:

- Los números se formatean con `toLocaleString("es-ES")`, como la plantilla (con ese formato `7820` no lleva separador).
- El ancho de la barra del top es `100 - i * 16` por ciento.
- Los retardos de animación y transición se conservan como estilos en línea (`i * 60`, `i * 80`, `i * 90` ms).

---

## Rutas y archivos

| Ruta                  | Archivo                            | Origen                              |
| --------------------- | ---------------------------------- | ----------------------------------- |
| `/`                   | `app/page.tsx`                     | `home.jsx` (nueva)                  |
| `/games`              | `app/games/page.tsx`               | antes `app/page.tsx`                |
| `/games/[id]`         | `app/games/[id]/page.tsx`          | antes `app/juegos/[id]/page.tsx`    |
| `/games/[id]/play`    | `app/games/[id]/play/page.tsx`     | antes `app/juegos/[id]/jugar/page.tsx` |
| `/login`              | `app/login/page.tsx`               | antes `app/acceso/page.tsx`         |
| `/hall-of-fame`       | `app/hall-of-fame/page.tsx`        | antes `app/salon/page.tsx`          |

Archivos nuevos:

- `lib/home-content.ts`
- `components/home-silhouettes.tsx` (servidor)
- `components/feature-icon.tsx` (servidor)
- `components/mini-card.tsx` (servidor, un `<Link className="mini-card">`)
- `components/reveal-observer.tsx` (cliente, no pinta nada)

Archivos modificados: `components/nav.tsx`, `components/game-card.tsx`, `components/game-player.tsx`, `components/auth-form.tsx`, `components/hall-of-fame.tsx`, `app/globals.css`, y las páginas movidas.

Las páginas son Server Components. Solo `reveal-observer.tsx` lleva `"use client"`.

---

## Plan de implementación

Antes de escribir código, leer las guías relevantes en `node_modules/next/dist/docs/app/` (lo exige `AGENTS.md`), en especial la de `PageProps` en rutas dinámicas y `guides/preserving-ui-state.md`.
La interfaz se construye con `/frontend-design` (lo exige `CLAUDE.md`), limitado a reproducir la plantilla.

1. Mover las rutas con `git mv` a `app/games/`, `app/games/[id]/play/`, `app/login/` y `app/hall-of-fame/`. Copiar la biblioteca actual (`app/page.tsx`) a `app/games/page.tsx`. Actualizar los tipos de `PageProps<"/games/[id]">` y `PageProps<"/games/[id]/play">`. `app/page.tsx` queda sin tocar por ahora.
2. Actualizar todos los enlaces: tarjetas y reproductor a `/games/...` y `/games/[id]/play`; "VOLVER AL VAULT" y "VOLVER A LA BIBLIOTECA" a `/games`; `router.push("/")` de `auth-form.tsx` a `/games`; barra a `/hall-of-fame` y `/login`. Verificar con el chequeo de tipos y buscando `juegos|jugar|acceso|salon` en `app/` y `components/`.
3. Actualizar `components/nav.tsx`: añadir "Inicio" (barra y panel móvil), logo a `/`, "Inicio" activo solo en `/`, "Biblioteca" activa en `/games` y `/games/*`.
4. Portar a `app/globals.css` los estilos de `references/templates/home-about/styles.css`: `HOME PAGE` (líneas 930–1070, incluye `.reveal`) y `ACTIVITY` + `PRICING` (líneas 1621–1744). No portar `ABOUT PAGE`, `GAMEPAD` ni `Theme variants`. Verificar que `npm run build` sigue pasando.
5. Crear `lib/home-content.ts`, `components/home-silhouettes.tsx` y `components/feature-icon.tsx`. Sustituir `app/page.tsx` por la home con solo el hero y sus dos botones como `<Link>`.
6. Crear `components/reveal-observer.tsx` (observa `.reveal:not(.in)`, añade `in` al hacerse visible y desconecta en la limpieza del efecto). Añadir a la home las secciones `// 01` y `// 02` con `components/mini-card.tsx`.
7. Añadir la sección de estadísticas y la sección `// 03` (últimas puntuaciones y top de jugadores).
8. Añadir la sección `// 04` (precios y preguntas frecuentes) y la llamada final.

---

## Criterios de aceptación

**Generales**

- [ ] `npm run lint` termina sin errores.
- [ ] `npx next typegen && npx tsc --noEmit` termina sin errores.
- [ ] `npm run build` termina sin errores.
- [ ] Ninguna ruta muestra errores ni avisos en la consola del navegador.
- [ ] `/` coincide visualmente con la home de `references/templates/home-about/arcade-vault-standalone.html`, en escritorio y a 375 px de ancho.
- [ ] Buscar `juegos`, `jugar`, `acceso` y `salon` en rutas y enlaces de `app/` y `components/` no da resultados.
- [ ] `/juegos`, `/acceso` y `/salon` devuelven 404.

**Rutas movidas**

- [ ] `/games` muestra el hero y las 8 tarjetas de la biblioteca, con búsqueda y filtros funcionando.
- [ ] Pulsar una tarjeta abre `/games/[id]` y "JUGAR AHORA" abre `/games/[id]/play`.
- [ ] `/games/no-existe` muestra la página 404.
- [ ] Enviar el formulario de `/login` lleva a `/games`, y "JUGAR COMO INVITADO" también.
- [ ] `/hall-of-fame` muestra 8 pestañas, un podio de 3 y una tabla de 12 filas.
- [ ] "VOLVER AL VAULT" y "VOLVER A LA BIBLIOTECA" llevan a `/games`.

**Navegación**

- [ ] La barra muestra "Inicio", "Biblioteca" y "Salón de la Fama", y no muestra "Acerca de".
- [ ] "Inicio" aparece activo en `/` y en ninguna otra ruta.
- [ ] "Biblioteca" aparece activa en `/games`, `/games/[id]` y `/games/[id]/play`, y no en `/`.
- [ ] "Salón de la Fama" aparece activo en `/hall-of-fame`.
- [ ] El logo lleva a `/`.
- [ ] En móvil, el panel incluye "Inicio" y se cierra al elegir un enlace.

**Home**

- [ ] El hero muestra "▸ INSERTA UNA MONEDA_", el título en tres líneas, el subtítulo, los botones "▶  EXPLORAR JUEGOS" y "✦  CREAR CUENTA", y "DESLIZA ▼".
- [ ] El hero contiene 8 siluetas decorativas ocultas para lectores de pantalla (`aria-hidden`).
- [ ] "EXPLORAR JUEGOS", "VER TODOS LOS JUEGOS →" e "INSERTAR MONEDA →" llevan a `/games`.
- [ ] "CREAR CUENTA" y "EMPEZAR GRATIS →" llevan a `/login`.
- [ ] "VER SALÓN →" lleva a `/hall-of-fame`.
- [ ] La sección `// 01` muestra 4 tarjetas con los colores cyan, yellow, magenta y green.
- [ ] La sección `// 02` muestra los 6 primeros juegos de `GAMES`, y cada miniatura abre su `/games/[id]`.
- [ ] La sección de estadísticas muestra "12+", "MILES" y "GLOBAL".
- [ ] La sección `// 03` muestra 7 filas de últimas puntuaciones, con `+184.220` en la primera y `+7820` en la sexta.
- [ ] El top muestra 5 filas, con las 3 primeras con clases `top1`, `top2` y `top3`, y barras de 100 %, 84 %, 68 %, 52 % y 36 %.
- [ ] La sección `// 04` muestra la tarjeta "JUGADOR VAULT" con 6 ventajas y 3 preguntas frecuentes.
- [ ] La llamada final muestra "¿LISTO PARA JUGAR?".
- [ ] Las secciones con clase `reveal` empiezan ocultas y reciben la clase `in` al entrar en pantalla.
- [ ] Ir a `/games` y volver con el botón Atrás deja todas las secciones de la home visibles y sin errores en consola.

---

## Decisiones

- **Sí:** home en `/` y biblioteca en `/games`. La plantilla distingue "Inicio" de "Biblioteca", y una landing debe ser la página de entrada.
- **No:** mantener la biblioteca en `/`. Habría que elegir entre perder la landing o esconderla en otra URL.
- **Sí:** rutas en inglés (`/games`, `/games/[id]/play`, `/login`, `/hall-of-fame`) por petición del usuario. Los textos visibles siguen en castellano.
- **Sí:** `/login` para la pantalla de acceso. La plantilla la llama `auth` pero `/login` es la URL más reconocible. Si se prefiere `/auth`, es un cambio de nombre de carpeta.
- **Sí:** `/hall-of-fame` para el salón, igual que el componente `hall-of-fame.tsx` ya existente.
- **No:** redirecciones desde las URLs antiguas. La aplicación no está publicada y no hay enlaces externos que conservar.
- **Sí:** tras iniciar sesión o entrar como invitado se va a `/games`, como la plantilla (que navega a la biblioteca). Mantiene el comportamiento del SPEC 01 con la nueva URL.
- **Sí:** réplica fiel con datos fijos, como en el SPEC 01. Actividad, top y estadísticas no se derivan de `seededScores`.
- **No:** derivar actividad y top de `seededScores`. Se aleja de la plantilla y añade lógica sin valor visual.
- **Sí:** solo se añade "Inicio" a la barra. "Acerca de" depende de otra pantalla y va en su propio spec.
- **Sí:** `next/link` en lugar de `navigate()`, y toda la miniatura es un `<Link>`. Mantiene las clases de la plantilla.
- **Sí:** animación `reveal` replicada, con un componente cliente mínimo que no pinta nada. El resto de la página sigue siendo Server Component.
- **Sí:** el observador se desconecta en la limpieza del efecto. Con `cacheComponents` la home queda montada pero oculta al navegar, y el efecto se vuelve a ejecutar al mostrarla.
- **No:** portar `ABOUT PAGE`, `GAMEPAD` ni `Theme variants` del CSS de la plantilla. No los usa ninguna pantalla de este spec.
- **Sí:** este spec cambia las URLs y los destinos descritos en los criterios del SPEC 01 (que quedan sustituidos por los de este documento para las rutas movidas). El SPEC 01 conserva su estado "Implementado".

---

## Riesgos

| Riesgo | Mitigación |
| ------ | ---------- |
| `.reveal` deja las secciones con `opacity: 0` hasta que el JS las muestra. Sin JavaScript, la home queda en blanco. | Se acepta por fidelidad a la plantilla. El observador se monta antes que las secciones con `reveal` (paso 6). |
| `.lb-link` y `.mini-card` están estilados como `button` y `div`. Un `<a>` puede verse distinto (subrayado, `display`). | Comprobar visualmente contra la plantilla y ajustar con `display` o `text-decoration` solo si hace falta. |
| Con `cacheComponents` la home permanece montada y oculta al navegar. Las secciones ya reveladas no deben volver a ocultarse. | El observador solo añade `in`, nunca lo quita. Se cubre con el último criterio de la home. |
| Renombrar carpetas deja referencias antiguas en `.next` o tipos generados. | Ejecutar `npx next typegen` tras mover las rutas y borrar `.next` si el chequeo de tipos falla. |
| El valor `100vh` del hero puede salirse de pantalla en móviles con barra de direcciones. | Es el comportamiento de la plantilla. No se corrige en este spec. |

---

## Qué **no** entra en este spec

- Página "Acerca de".
- Datos reales de actividad, ranking o estadísticas.
- Redirecciones desde las rutas antiguas.
- Traducción de los textos visibles al inglés.
- Tema alternativo y mando de la plantilla.
- Rediseño de la plantilla.

Cada uno, si llega, va en su propio spec.
