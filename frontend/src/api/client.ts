import createClient from "openapi-fetch";
import { messaggioErrore } from "../lib/errori";
import type { paths } from "./schema";

export const api = createClient<paths>({ baseUrl: "" });

// Sessione scaduta: torna al login ricordando la pagina. Le rotte /auth gestiscono il 401 da sole.
api.use({
  onResponse({ request, response }) {
    if (response.status === 401 && location.pathname !== "/login" && !new URL(request.url).pathname.startsWith("/api/auth/")) {
      const da = location.pathname + location.search;
      location.assign(`/login?da=${encodeURIComponent(da)}`);
    }
  },
});

export class ErroreApi extends Error {}
const CONNESSIONE = "Connessione al server non riuscita. Riprova tra poco.";

// Messaggio leggibile dal `{"detail": ...}` di FastAPI.
export function messaggio(errore: unknown): string {
  const d = (errore as { detail?: unknown } | undefined)?.detail;
  return d === undefined ? "Qualcosa è andato storto. Riprova." : messaggioErrore(d);
}

// Estrae i dati da una risposta openapi-fetch, oppure lancia l'errore con il messaggio del backend.
export async function dati<T>(p: Promise<{ data?: T; error?: unknown; response: Response }>): Promise<T> {
  let esito;
  try {
    esito = await p;
  } catch {
    // fetch fallita (rete, CORS dopo la scadenza di Cloudflare Access) o corpo non JSON (HTML al posto dell'API).
    throw new ErroreApi(CONNESSIONE);
  }
  const { data, error, response } = esito;
  if (error !== undefined || !response.ok) throw new ErroreApi(messaggio(error));
  return data as T;
}
