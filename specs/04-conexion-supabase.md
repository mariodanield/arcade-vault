# SPEC 04 — Conexión con Supabase

> **Estado:** Implementado
> **Depende de:** SPEC 03
> **Fecha:** 2026-12-23
> **Objetivo:** Conectar la aplicación Next.js con el proyecto de Supabase mediante un cliente de navegador, un cliente de servidor y una ruta que comprueba que la conexión funciona.

---

## Por qué existe este spec

La autenticación, las puntuaciones, realtime y edge functions necesitarán Supabase.
Este spec pone solo la base común, para que cada una de esas piezas llegue en su propio spec sin repetir la configuración.
El proyecto de Supabase no tiene hoy ninguna tabla en `public`, y este spec no crea ninguna.

---

## Alcance

**Dentro:**

- Dependencias `@supabase/supabase-js` y `@supabase/ssr`.
- Cliente de navegador en `lib/supabase/client.ts`.
- Cliente de servidor en `lib/supabase/server.ts`, con las cookies de `next/headers`.
- Ruta `GET /api/health` que comprueba la conexión sin exponer secretos.
- Variables `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, documentadas en `.env.example`.
- `SUPABASE_DB_PASSWORD` documentada en `.env.example` como variable exclusiva de la CLI.

**Fuera (para specs futuros):**

- Autenticación, registro, OAuth y cualquier cambio en `/login`, en la barra o en `components/session-provider.tsx`.
- `proxy.ts` para refrescar la sesión. Va con el spec de autenticación.
- Tablas, migraciones, políticas RLS y tipos generados de la base de datos.
- Puntuaciones reales y salón de la fama con datos de Supabase.
- Realtime.
- Edge functions.
- Supabase CLI (`supabase init`, `supabase link` y la carpeta `supabase/`).
- Clave secreta (`sb_secret_…` o `service_role`) y cliente de administración.
- Tests automáticos (no hay framework instalado).

El modo invitado sigue igual y ninguna ruta exige sesión.

---

## Modelo de datos

Este spec no introduce tablas ni tipos de dominio.

Variables de entorno:

| Variable                               | La lee la app | Valor                                             |
| -------------------------------------- | ------------- | ------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Sí            | URL del proyecto de Supabase.                     |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Sí            | Clave _publishable_ (`sb_publishable_…`).         |
| `SUPABASE_DB_PASSWORD`                 | No            | Contraseña de la base de datos, solo para la CLI. |

Respuesta de `GET /api/health`:

```ts
type HealthResponse =
  | { status: "ok" } // HTTP 200
  | { status: "error"; reason: "missing-env" | "rejected" | "unreachable" }; // HTTP 503
```

- `missing-env`: falta la URL o la clave.
- `rejected`: Supabase responde con un código que no es 2xx.
- `unreachable`: la petición falla o supera los 5 segundos.

---

## Rutas y archivos

| Ruta          | Archivo                   |
| ------------- | ------------------------- |
| `/api/health` | `app/api/health/route.ts` |

Archivos nuevos:

- `lib/supabase/env.ts` (lee y valida las dos variables públicas)
- `lib/supabase/client.ts` (`createClient()` con `createBrowserClient`)
- `lib/supabase/server.ts` (`createClient()` asíncrono con `createServerClient`)
- `app/api/health/route.ts`

Archivos modificados: `.env.example`, `package.json` y `package-lock.json`.

Ningún componente ni página cambia.

---

## Plan de implementación

Antes de escribir código, leer las guías relevantes en `node_modules/next/dist/docs/app/` (lo exige `AGENTS.md`), en especial la de Route Handlers, la de variables de entorno y `getting-started/caching.md`.
Consultar también la guía vigente de Supabase "Creating a client for SSR".
No hay interfaz nueva, así que `/frontend-design` no aplica.

1. Instalar las dependencias con `npm install @supabase/supabase-js @supabase/ssr`. Verificar que `npm run build` sigue pasando.
2. Completar `.env.example` con las dos variables públicas y con un comentario sobre `SUPABASE_DB_PASSWORD`, sin valores reales. Añadir a `.env.local` la URL y la clave publishable del proyecto.
3. Crear `lib/supabase/env.ts`. Lee cada variable con su nombre literal (`process.env.NEXT_PUBLIC_…`), porque Next.js solo sustituye en el navegador las referencias estáticas. Si falta alguna, lanza un error que la nombra.
4. Crear `lib/supabase/client.ts` y `lib/supabase/server.ts` siguiendo la guía de Supabase. Verificar con el chequeo de tipos.
5. Crear `app/api/health/route.ts`. Llama primero a `connection()` para que la respuesta nunca se prerenderice en el build. Después crea el cliente de servidor y pide `GET {URL}/auth/v1/health` con la cabecera `apikey`. Verificar abriendo `/api/health` con `npm run dev`.

---

## Criterios de aceptación

- [ ] `npm run lint` termina sin errores.
- [ ] `npx next typegen && npx tsc --noEmit` termina sin errores.
- [ ] `npm run build` termina sin errores, también sin las variables de Supabase definidas.
- [ ] Con las variables correctas, `GET /api/health` devuelve 200 y `{"status":"ok"}`.
- [ ] Sin `NEXT_PUBLIC_SUPABASE_URL` o sin la clave, devuelve 503 con `reason: "missing-env"`.
- [ ] Con una clave inventada, devuelve 503 con `reason: "rejected"`.
- [ ] Con una URL que no resuelve, devuelve 503 con `reason: "unreachable"`.
- [ ] La respuesta de `/api/health` no contiene la URL, la clave ni el mensaje de error original.
- [ ] `lib/supabase/client.ts` y `lib/supabase/server.ts` exportan `createClient`.
- [ ] `.env.example` contiene las tres variables de Supabase sin valores reales.
- [ ] `.env.local` sigue ignorado por git.
- [ ] `SUPABASE_DB_PASSWORD` no aparece en `app/`, `components/` ni `lib/`.
- [ ] Las rutas existentes se ven y se comportan igual que antes.
- [ ] `public` sigue sin tablas en el proyecto de Supabase.

---

## Decisiones

- **Sí:** este spec solo conecta. La autenticación y los datos tienen decisiones propias y van aparte.
- **Sí:** `@supabase/ssr` además de `supabase-js`. La sesión en cookies hará falta en el spec de autenticación y así los clientes no se reescriben.
- **Sí:** cliente de navegador y de servidor desde ahora. El de navegador servirá para realtime.
- **No:** `proxy.ts`. Sin autenticación no hay sesión que refrescar.
- **Sí:** clave _publishable_, que es la recomendada actualmente y puede llegar al navegador.
- **No:** clave secreta. Nada de este spec necesita saltarse RLS.
- **Sí:** `/api/health` permanente. Permite comprobar la conexión también en un despliegue.
- **No:** script de comprobación manual. No probaría el código que se ejecuta dentro de Next.js.
- **Sí:** comprobar contra `/auth/v1/health`. No necesita tablas.
- **No:** crear una tabla de prueba. Ensucia el esquema solo para verificar.
- **No:** Supabase CLI en este spec. Se añade con el primer spec que tenga tablas o edge functions.
- **Sí:** mantener `SUPABASE_DB_PASSWORD` en `.env.example`, sin prefijo `NEXT_PUBLIC_`.

---

## Riesgos

| Riesgo                                                                                                | Mitigación                                                                                 |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Con `cacheComponents`, el build podría prerenderizar `/api/health` y congelar la respuesta.           | `connection()` al principio del handler (paso 5).                                          |
| El cliente de navegador no lo usa ninguna pantalla todavía, así que solo se valida por tipos y build. | Se acepta. Lo probará el primer spec que lo use.                                           |
| `/api/health` es pública y cada llamada genera una petición a Supabase.                               | Se acepta por ahora. La respuesta no revela nada y la petición tiene límite de 5 segundos. |
| La clave publishable es visible en el navegador.                                                      | Es su uso previsto. Todo spec que cree tablas debe activar RLS.                            |

---

## Qué **no** entra en este spec

- Autenticación y `proxy.ts`.
- Tablas, migraciones, RLS y puntuaciones.
- Realtime y edge functions.
- Supabase CLI y clave secreta.

Cada uno, si llega, va en su propio spec.
