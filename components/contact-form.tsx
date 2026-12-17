"use client";

import { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { sendContactMessage } from "@/app/about/actions";
import { validateContact } from "@/lib/contact";

export function ContactForm() {
  // La ruta se oculta sin desmontarse al salir: cambiar la clave vacía el formulario.
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => () => setVisit((v) => v + 1), []);

  return <ContactCard key={visit} />;
}

type Status = "idle" | "sending" | "sent" | "error";

function ContactCard() {
  const [form, setForm] = useState({ name: "", email: "", msg: "" });
  const [sent, setSent] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [shake, setShake] = useState(false);
  const [, startTransition] = useTransition();
  const shakeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(shakeTimer.current), []);

  const doShake = () => {
    setShake(true);
    clearTimeout(shakeTimer.current);
    shakeTimer.current = setTimeout(() => setShake(false), 400);
  };

  const onSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "sending") return;
    if (!validateContact(form)) {
      doShake();
      return;
    }

    // Incluye el campo oculto "website" (honeypot) junto a los tres campos visibles.
    const data = new FormData(e.currentTarget);
    setStatus("sending");
    startTransition(async () => {
      try {
        const result = await sendContactMessage(data);
        if (result.ok) {
          setSent(result.name);
          setStatus("sent");
        } else if (result.reason === "invalid") {
          setStatus("idle");
          doShake();
        } else {
          setStatus("error");
        }
      } catch {
        // Fallo de red o excepción en el servidor: mismo mensaje que un rechazo de Resend.
        setStatus("error");
      }
    });
  };

  const reset = () => {
    setSent(null);
    setStatus("idle");
    setForm({ name: "", email: "", msg: "" });
  };

  return (
    <form className={"contact-form" + (shake ? " shake" : "")} onSubmit={onSubmit}>
      {!sent ? (
        <>
          <div className="field">
            <label>NOMBRE</label>
            <input name="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="px_kai" />
          </div>
          <div className="field">
            <label>CORREO ELECTRÓNICO</label>
            <input name="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="jugador@vault.gg" />
          </div>
          <div className="field">
            <label>MENSAJE</label>
            <textarea name="msg" rows={5} value={form.msg} onChange={(e) => setForm({ ...form, msg: e.target.value })} placeholder="Cuéntanos qué tienes en mente…"></textarea>
          </div>

          {/* Honeypot: un humano no lo ve ni lo alcanza con el tabulador; un bot suele rellenarlo. */}
          <div aria-hidden="true" inert style={{ position: "absolute", left: -9999, width: 1, height: 1, overflow: "hidden" }}>
            <label>
              WEBSITE
              <input name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
            </label>
          </div>

          {status === "error" && (
            <div className="contact-error" role="alert">
              [ERROR] No se pudo enviar el mensaje. Inténtalo de nuevo.
            </div>
          )}
          <button className="btn xl press" type="submit" disabled={status === "sending"} style={{ width: "100%" }}>
            {status === "sending" ? "▶  ENVIANDO…" : "▶  ENVIAR MENSAJE"}
          </button>
        </>
      ) : (
        <div className="terminal-success">
          <div className="term-bar">
            <span className="dot r"></span><span className="dot y"></span><span className="dot g"></span>
            <span className="term-title">VAULT-OS // TERMINAL</span>
          </div>
          <div className="term-body">
            <div className="line"><span className="prompt">vault@arcade:~$</span> ./send_message --to=team</div>
            <div className="line dim">[OK] Conectando con servidor…</div>
            <div className="line dim">[OK] Validando contenido…</div>
            <div className="line dim">[OK] Transmitiendo paquete…</div>
            <div className="line success">&gt; MENSAJE RECIBIDO. TE RESPONDEREMOS PRONTO. GRACIAS, {sent.toUpperCase()}.<span className="caret">_</span></div>
            <div style={{ marginTop: 18 }}>
              <button className="btn ghost" type="button" onClick={reset}>ENVIAR OTRO MENSAJE</button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
