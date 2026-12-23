import { connection } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
type HealthResponse =
  | { status: "ok" }
  | { status: "error"; reason: "missing-env" | "rejected" | "unreachable" };
const TIMEOUT_MS = 5000;
function respond(body: HealthResponse) {
  return Response.json(body, { status: body.status === "ok" ? 200 : 503 });
}
export async function GET() {
  // Evita que el build prerenderice la respuesta. Va fuera de los try para no
  // capturar la interrupción con la que Next detiene el prerender.
  await connection();
  let env: ReturnType<typeof getSupabaseEnv>;
  try {
    env = getSupabaseEnv();
  } catch (error) {
    console.error("[health]", error);
    return respond({ status: "error", reason: "missing-env" });
  }
  try {
    // Comprueba que el cliente de servidor se puede crear con esta configuración.
    await createClient();
    const response = await fetch(`${env.url}/auth/v1/health`, {
      headers: { apikey: env.publishableKey },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      console.error("[health] Supabase respondió", response.status);
      return respond({ status: "error", reason: "rejected" });
    }
    return respond({ status: "ok" });
  } catch (error) {
    console.error("[health]", error);
    return respond({ status: "error", reason: "unreachable" });
  }
}
