type ErrorePydantic = { loc?: unknown[]; msg?: string };

/** Testo leggibile dal `detail` di FastAPI: stringa, categorie sconosciute o lista di errori Pydantic. */
export function messaggioErrore(detail: unknown): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length && detail.every((e: ErrorePydantic) => typeof e?.msg === "string")) {
    return (detail as ErrorePydantic[]).map((e) => (e.loc?.length ? `${e.loc.at(-1)}: ${e.msg}` : e.msg)).join(". ");
  }
  const cat = (detail as { categorie_sconosciute?: unknown } | null)?.categorie_sconosciute;
  if (Array.isArray(cat)) return `Categorie sconosciute: ${cat.join(", ")}. Aggiungile in Impostazioni.`;
  return "Errore imprevisto";
}
