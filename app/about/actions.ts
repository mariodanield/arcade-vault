"use server";

import { Resend } from "resend";
import { validateContact, type ContactResult } from "@/lib/contact";

const DEFAULT_FROM = "onboarding@resend.dev";

// FormData puede traer archivos o campos ausentes: solo se aceptan cadenas.
function field(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

// Una acción es un punto de entrada público (cualquiera puede enviarle un POST):
// por eso se revalida todo aquí, aunque el formulario ya lo haya comprobado.
export async function sendContactMessage(formData: FormData): Promise<ContactResult> {
  const name = field(formData, "name").trim();
  const email = field(formData, "email").trim();
  const msg = field(formData, "msg").trim();

  // Honeypot: un humano no ve este campo. Se responde éxito para que el bot no se entere.
  if (field(formData, "website") !== "") {
    return { ok: true, name };
  }

  if (!validateContact({ name, email, msg })) {
    return { ok: false, reason: "invalid" };
  }

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!apiKey || !to) {
    console.error("[contact] Falta RESEND_API_KEY o CONTACT_TO_EMAIL: no se envía el mensaje.");
    return { ok: false, reason: "send-failed" };
  }
  const from = process.env.CONTACT_FROM_EMAIL || DEFAULT_FROM;

  // Sin saltos de línea en el asunto: evita la inyección de cabeceras a través del nombre.
  const subjectName = name.replace(/[\r\n]+/g, " ");

  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from,
    to,
    replyTo: email,
    subject: `[Arcade Vault] Mensaje de ${subjectName}`,
    text: `Nombre: ${name}\nCorreo: ${email}\n\n${msg}\n`,
  });

  if (error) {
    // Solo el motivo de Resend: nunca el contenido del mensaje ni la clave.
    console.error(`[contact] Resend rechazó el envío (${error.name}): ${error.message}`);
    return { ok: false, reason: "send-failed" };
  }

  return { ok: true, name };
}
