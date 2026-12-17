# SPEC 03 — Página "Acerca de" y formulario de contacto con Resend

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-17
> **Objetivo:** Crear la página `/about` como réplica visual fiel de `references/templates/home-about/about.jsx` y hacer que su formulario de contacto envíe un correo real mediante Resend.

---

## Alcance

**Dentro:**

- Página `/about` con las secciones de `about.jsx`: hero "ACERCA DE ARCADE VAULT", tres destacados con icono pixel, divisor animado y sección de contacto.
- Enlace "Acerca de" en la barra y en el panel móvil, activo en `/about`.
- Animación de entrada `reveal` del divisor y de la sección de contacto, con el `RevealObserver` del SPEC 02.
- Formulario con nombre, correo y mensaje, con el comportamiento de la plantilla: si falta un campo, el formulario tiembla (`shake`) y no se envía.
- Terminal de éxito de la plantilla tras un envío correcto, con el nombre en mayúsculas y el botón "ENVIAR OTRO MENSAJE".
- Envío real del correo con Resend desde una Server Action.
- Validación en servidor (campos obligatorios, formato de correo y longitudes máximas).
- Campo honeypot anti-bots.
- Estado "enviando" en el botón y estado de error en estilo terminal si Resend falla. Ambos son nuevos respecto a la plantilla.
- Estilos `ABOUT PAGE` de `references/templates/home-about/styles.css` (líneas 1071–1146) portados a `app/globals.css`.
- Variables de entorno `RESEND_API_KEY`, `CONTACT_TO_EMAIL` y `CONTACT_FROM_EMAIL`, documentadas en `.env.example`.
- Textos, clases CSS, estilos en línea y datos fijos idénticos a la plantilla.

**Fuera (para specs futuros):**

- Copia de confirmación al visitante.
- Límite de envíos por IP (rate limit).
- Dominio propio verificado en Resend (el remitente de este spec es `onboarding@resend.dev`).
- Guardar los mensajes en base de datos o mostrarlos en un panel.
- Plantilla HTML del correo (el correo es de texto plano).
- Adjuntos, captcha o selector de asunto.
- Tema alternativo y mando (`GAMEPAD`, `Theme variants`) de `styles.css`.
- Traducir al inglés los textos visibles (la interfaz sigue en castellano; solo la URL es `/about`).
- Mejoras de accesibilidad o de diseño respecto a la plantilla.
- Tests automáticos (no hay framework instalado).

---

## Modelo de datos

La página no introduce tipos de dominio. El contenido fijo (los tres destacados y los tres avisos de contacto) va en línea en el JSX, como en la plantilla.

`lib/contact.ts` define la entrada, el resultado y la validación, compartidos entre cliente y servidor.

```ts
export interface ContactInput {
  name: string;
  email: string;
  msg: string;
}

export type ContactResult =
  | { ok: true; name: string }
  | { ok: false; reason: "invalid" | "send-failed" };

export const CONTACT_LIMITS = { name: 60, email: 120, msg: 2000 } as const;

export function validateContact(input: ContactInput): boolean;
```

Variables de entorno (solo servidor, sin prefijo `NEXT_PUBLIC_`):

| Variable             | Obligatoria | Valor                                                              |
| -------------------- | ----------- | ------------------------------------------------------------------ |
| `RESEND_API_KEY`     | Sí          | Clave de la API de Resend.                                         |
| `CONTACT_TO_EMAIL`   | Sí          | Destinatario de los mensajes. Con `onboarding@resend.dev` debe ser el correo del dueño de la cuenta de Resend. |
| `CONTACT_FROM_EMAIL` | No          | Remitente. Si falta, `onboarding@resend.dev`.                      |

Convenciones:

- `validateContact` recorta los espacios (`trim`), exige los tres campos con texto, aplica `CONTACT_LIMITS` y comprueba el correo con una expresión simple (`algo@algo.algo`, sin espacios).
- El honeypot es un campo `website` del `FormData`. No forma parte de `ContactInput`.
- Correo enviado: remitente `CONTACT_FROM_EMAIL`, destinatario `CONTACT_TO_EMAIL`, `replyTo` el correo del visitante, asunto `[Arcade Vault] Mensaje de {name}` (sin saltos de línea en `name`) y cuerpo de texto plano con nombre, correo y mensaje.

---

## Rutas y archivos

| Ruta     | Archivo              | Origen                  |
| -------- | -------------------- | ----------------------- |
| `/about` | `app/about/page.tsx` | `about.jsx` (`About`)   |

Archivos nuevos:

- `components/highlight-icon.tsx` (servidor; iconos `HEART`, `BROWSER` y `PLANT`, portados de `HighlightIcon`)
- `components/contact-form.tsx` (cliente; formulario, shake, estados y terminal de éxito)
- `app/about/actions.ts` (`"use server"`; acción `sendContactMessage`)
- `lib/contact.ts`
- `.env.example`

Archivos modificados: `components/nav.tsx`, `app/globals.css`, `package.json` y `package-lock.json` (dependencia `resend`) y `.gitignore` (excepción para `.env.example`).

La página es un Server Component. Solo `contact-form.tsx` y el `RevealObserver` existente llevan `"use client"`.

---

## Plan de implementación

Antes de escribir código, leer las guías relevantes en `node_modules/next/dist/docs/app/` (lo exige `AGENTS.md`), en especial `guides/forms.md`, `getting-started/mutating-data.md` y `guides/preserving-ui-state.md`.
La interfaz se construye con `/frontend-design` (lo exige `CLAUDE.md`), limitado a reproducir la plantilla.

1. Portar a `app/globals.css` los estilos `ABOUT PAGE` de la plantilla (líneas 1071–1146, incluye `shake`, `pxblink`, `.terminal-success` y `.btn.press:active`). Comprobar que `blink` ya existe y que ningún nombre de keyframes choca con los de Tailwind (ver SPEC 02, commit del `pulse`). Verificar que `npm run build` sigue pasando.
2. Crear `components/highlight-icon.tsx` y `app/about/page.tsx` con el hero, los tres destacados y el divisor. Montar `<RevealObserver />` antes del divisor. Abrir `/about` en el navegador.
3. Actualizar `components/nav.tsx`: añadir "Acerca de" en la barra y en el panel móvil, activo solo cuando `pathname === "/about"`.
4. Instalar `resend` con `npm install resend`. Crear `.env.example` con las tres variables y añadir `!.env.example` a `.gitignore`. Crear `lib/contact.ts` con los tipos, `CONTACT_LIMITS` y `validateContact`. Verificar con el chequeo de tipos.
5. Crear `app/about/actions.ts` con `sendContactMessage(formData)`: si `website` trae valor, devolver `{ ok: true }` sin enviar; si `validateContact` falla, devolver `invalid`; si falta `RESEND_API_KEY` o `CONTACT_TO_EMAIL`, o Resend devuelve `error`, registrar el motivo en el servidor y devolver `send-failed`. Verificar con el chequeo de tipos y `npm run lint`.
6. Crear `components/contact-form.tsx` y añadir a la página la sección de contacto con la columna de introducción y el formulario. Estados del formulario: inactivo, enviando, enviado y error. Cambiar la clave del formulario al ocultarse la ruta para vaciarlo (mismo patrón que `components/auth-form.tsx`). Probar el envío completo con claves reales en `.env.local`.

---

## Criterios de aceptación

**Generales**

- [ ] `npm run lint` termina sin errores.
- [ ] `npx next typegen && npx tsc --noEmit` termina sin errores.
- [ ] `npm run build` termina sin errores.
- [ ] `/about` no muestra errores ni avisos en la consola del navegador.
- [ ] `/about` coincide visualmente con la pantalla "Acerca de" de `references/templates/home-about/arcade-vault-standalone.html`, en escritorio y a 375 px de ancho.
- [ ] `RESEND_API_KEY` no aparece en ningún archivo bajo `app/`, `components/` ni `lib/`, ni en el JavaScript enviado al navegador.
- [ ] `.env.local` sigue ignorado por git y `.env.example` aparece como archivo nuevo en `git status`.

**Navegación**

- [ ] La barra muestra "Inicio", "Biblioteca", "Salón de la Fama" y "Acerca de", en ese orden.
- [ ] "Acerca de" aparece activo en `/about` y en ninguna otra ruta.
- [ ] Ninguna otra entrada de la barra aparece activa en `/about`.
- [ ] En móvil, el panel incluye "Acerca de" y se cierra al elegirlo.

**Página**

- [ ] El hero muestra "▸ ACERCA DE", el título "ACERCA DE ARCADE VAULT" y el párrafo de la misión.
- [ ] Hay 3 destacados con los colores magenta, cyan y green y sus iconos pixel.
- [ ] El divisor muestra 24 píxeles parpadeantes y está oculto para lectores de pantalla (`aria-hidden`).
- [ ] La sección de contacto muestra "▸ CONTACTO", "CONTÁCTANOS", el texto de introducción y los tres avisos ("RESPUESTA EN 24-48H", "SUGERENCIAS BIENVENIDAS", "SIN SPAM, JAMÁS").
- [ ] El divisor y la sección de contacto empiezan ocultos y reciben la clase `in` al entrar en pantalla.
- [ ] Ir a `/games` y volver con el botón Atrás deja la página visible, sin errores en consola y con el formulario vacío.

**Formulario**

- [ ] Con cualquier campo vacío o solo con espacios, pulsar "▶  ENVIAR MENSAJE" hace temblar el formulario durante 400 ms y no se envía ninguna petición al servidor.
- [ ] Con los tres campos rellenos, el botón pasa a deshabilitado con el texto "▶  ENVIANDO…" mientras dura el envío.
- [ ] Un envío correcto muestra la terminal con "> MENSAJE RECIBIDO. TE RESPONDEREMOS PRONTO. GRACIAS, {NOMBRE EN MAYÚSCULAS}.".
- [ ] El correo llega a `CONTACT_TO_EMAIL` con asunto `[Arcade Vault] Mensaje de {name}` y con nombre, correo y mensaje en el cuerpo.
- [ ] Responder a ese correo escribe al correo que dejó el visitante (`replyTo`).
- [ ] "ENVIAR OTRO MENSAJE" vuelve al formulario con los tres campos vacíos.
- [ ] Con `RESEND_API_KEY` inválida o ausente, el formulario sigue visible con lo escrito y muestra una línea de error en estilo terminal ("[ERROR] …"), y no aparece la terminal de éxito.
- [ ] Tras un error, pulsar "▶  ENVIAR MENSAJE" de nuevo reintenta el envío.
- [ ] Una petición directa a la acción con un mensaje de más de 2000 caracteres o un correo sin formato válido devuelve `invalid` y no llama a Resend.
- [ ] Una petición con el campo `website` relleno devuelve éxito, pero no llega ningún correo.
- [ ] El campo `website` no es visible, no recibe foco con el tabulador y está oculto para lectores de pantalla.

---

## Decisiones

- **Sí:** ruta `/about`, en inglés, igual que el resto de rutas tras el SPEC 02. Los textos visibles siguen en castellano.
- **Sí:** un solo spec para la página y el envío. El formulario es la única razón de ser de la sección de contacto, y separarlos dejaría un formulario que no hace nada.
- **Sí:** Server Action en lugar de Route Handler. La clave de Resend nunca llega al cliente, no hay endpoint público que documentar y la acción se invoca desde el `onSubmit`.
- **No:** `POST /api/contact`. Solo compensa si otro cliente (móvil o externo) lo necesita.
- **Sí:** remitente `onboarding@resend.dev` por defecto, leído de `CONTACT_FROM_EMAIL`. No requiere dominio y, con él, Resend solo entrega al dueño de la cuenta, que es el destinatario previsto. Pasar a un dominio propio es cambiar una variable.
- **No:** dominio verificado en este spec. Depende de DNS y de tener un dominio, y no cambia el código.
- **Sí:** el destinatario sale de `CONTACT_TO_EMAIL` y no del código, para no publicar un correo personal en el repositorio.
- **Sí:** correo de texto plano con `replyTo` al visitante. Responder desde el cliente de correo es el flujo esperado, y una plantilla HTML añade trabajo sin valor para quien lo recibe.
- **Sí:** el resultado de Resend se comprueba por `error`, no con `try/catch`. El SDK devuelve `{ data, error }` y no lanza en errores de la API.
- **Sí:** error en estilo terminal con el formulario visible y los datos conservados. Perder el mensaje escrito por un fallo ajeno al usuario es peor que una línea de error nueva en el CSS.
- **No:** mostrar al visitante el motivo técnico del fallo. Se registra en el servidor y el usuario solo ve un mensaje genérico.
- **Sí:** validación en servidor además de la del cliente, con la misma función `validateContact`. La del cliente se puede saltar.
- **Sí:** honeypot `website` que responde éxito sin enviar. El bot no aprende que fue detectado.
- **No:** rate limit por IP. En memoria no es fiable en serverless y lo correcto necesita Redis o KV, que el proyecto no tiene.
- **No:** copia de confirmación al visitante. Duplica envíos y, con `onboarding@resend.dev`, Resend la rechazaría.
- **Sí:** estado "enviando" con el botón deshabilitado, para evitar envíos dobles. Es un añadido mínimo a la plantilla y no cambia su aspecto en reposo.
- **Sí:** el formulario se vacía al ocultarse la ruta, igual que `auth-form.tsx`. Con `cacheComponents` React conserva el estado de la ruta oculta, y un mensaje a medias o una terminal de éxito antigua no deben reaparecer.
- **Sí:** los estilos `ABOUT PAGE` se portan completos. El SPEC 02 los dejó fuera a propósito para este spec.
- **Sí:** réplica fiel, incluido el hero sin `reveal` y los destacados con `transitionDelay` en línea sin efecto visible, como en la plantilla.

---

## Riesgos

| Riesgo | Mitigación |
| ------ | ---------- |
| Con `onboarding@resend.dev`, Resend rechaza cualquier destinatario que no sea el dueño de la cuenta. | Documentarlo en `.env.example`. El error se registra en el servidor con el motivo de Resend. |
| Sin `RESEND_API_KEY` el formulario falla para siempre en local. | Es el caso "clave ausente" de los criterios: debe verse el error de terminal, no una pantalla rota. `.env.example` explica cómo obtenerla. |
| Inyección de cabeceras: un nombre con saltos de línea podría alterar el asunto. | Quitar saltos de línea de `name` antes de construir el asunto. |
| `.gitignore` ignora `.env*`, así que `.env.example` no se versionaría. | Añadir `!.env.example` y comprobarlo en `git status` (paso 4). |
| El nombre `shake` o `pxblink` puede chocar con keyframes de Tailwind, como ocurrió con `pulse` en el SPEC 02. | Comprobar los nombres en el paso 1. Tailwind no define ninguno de los dos. |
| Con `cacheComponents` la ruta se queda montada y oculta al navegar. | Cambiar la clave del formulario al ocultarse (paso 6) y el observador solo añade `in`, como en el SPEC 02. |
| `.reveal` deja el contacto con `opacity: 0` hasta que el JS lo muestra. | Se acepta por fidelidad a la plantilla, igual que en la home. |
| Un bot sofisticado ignora el honeypot y el servidor envía correos de spam. | Se acepta en este spec. Si ocurre, el siguiente paso es un spec de rate limit o captcha. |

---

## Qué **no** entra en este spec

- Copia de confirmación al visitante.
- Rate limit por IP, captcha o selector de asunto.
- Dominio propio verificado en Resend.
- Persistencia de los mensajes o panel de lectura.
- Plantilla HTML del correo y adjuntos.
- Tema alternativo y mando de la plantilla.
- Traducción de los textos visibles al inglés.
- Rediseño de la plantilla.

Cada uno, si llega, va en su propio spec.
