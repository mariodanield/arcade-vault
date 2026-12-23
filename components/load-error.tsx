"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** Aviso cuando Supabase no responde. REINTENTAR vuelve a pedir la página al servidor. */
export function LoadError() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div className="load-state error" role="alert">
      <div className="load-title">No se pudo cargar</div>
      <p>El Vault no responde. Vuelve a intentarlo en unos segundos.</p>
      <button
        className="btn magenta"
        disabled={pending}
        onClick={() => startTransition(() => router.refresh())}
      >
        {pending ? "CARGANDO…" : "REINTENTAR"}
      </button>
    </div>
  );
}
