// Il backend tipizza i report come dizionari generici: qui il formato reale.
export type RigaReport = { categoria: string; speso_cent: number; budget_cent: number; resta_cent: number; pct: number; stato: "verde" | "arancio" | "rosso" | "ok" };
export type Report = {
  righe: RigaReport[];
  totale_speso_cent: number;
  totale_budget_cent: number;
  fuori: Record<string, number>;
  entrate: Record<string, number>;
  saldo_cent: number;
  giorni_passati: number;
  giorni: number;
};
export type RigaAndamento = { mese: string; entrate_cent: number; uscite_cent: number; risparmio_cent: number; obiettivo_cent: number | null };
export type Settimana = { da: string; a: string; categorie: { categoria: string; conteggio: number; totale_cent: number }[] };

const somma = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);

/** Stipendio atteso: il minimo tra i mesi disponibili (la tredicesima di dicembre non si ripete a gennaio). 0 se non ce ne sono. */
export function stipendioAtteso(precedenti: (Report | undefined)[]): number {
  const v = precedenti.flatMap((r) => r?.entrate?.Stipendio ?? []);
  return v.length ? Math.min(...v) : 0;
}

/**
 * Previsione di fine mese: entrate attese meno tutto il budget (o la spesa reale se sforato) meno i fuori budget.
 * Se lo stipendio non e ancora arrivato si assume `stipendioAtteso`.
 */
export function saldoPrevisto(r: Report, stipendioAttesoCent: number): number {
  const attese = somma(r.entrate) + ("Stipendio" in r.entrate ? 0 : stipendioAttesoCent);
  const spese = r.righe.reduce((t, x) => t + Math.max(x.speso_cent, x.budget_cent), 0);
  return attese - spese - somma(r.fuori);
}

const giornoStipendio = (anno: number, mese: number, giorno: number) =>
  new Date(anno, mese, Math.min(giorno, new Date(anno, mese + 1, 0).getDate()));

/** Giorni da oggi al prossimo stipendio (0 se arriva oggi). Nei mesi corti ripiega sull'ultimo giorno. */
export function giorniAlloStipendio(oggi: Date, giorno: number): number {
  const o = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate());
  let t = giornoStipendio(o.getFullYear(), o.getMonth(), giorno);
  if (t < o) t = giornoStipendio(o.getFullYear(), o.getMonth() + 1, giorno);
  return Math.round((t.getTime() - o.getTime()) / 86_400_000);
}
