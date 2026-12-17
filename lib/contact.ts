export interface ContactInput {
  name: string;
  email: string;
  msg: string;
}

export type ContactResult =
  | { ok: true; name: string }
  | { ok: false; reason: "invalid" | "send-failed" };

export const CONTACT_LIMITS = { name: 60, email: 120, msg: 2000 } as const;

// algo@algo.algo, sin espacios.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Se usa en el cliente (para hacer temblar el formulario) y en el servidor (única comprobación fiable).
export function validateContact(input: ContactInput): boolean {
  const name = input.name.trim();
  const email = input.email.trim();
  const msg = input.msg.trim();

  if (!name || !email || !msg) return false;
  if (name.length > CONTACT_LIMITS.name) return false;
  if (email.length > CONTACT_LIMITS.email) return false;
  if (msg.length > CONTACT_LIMITS.msg) return false;
  return EMAIL_RE.test(email);
}
