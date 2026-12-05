import type { components } from "../api/schema";

export type Mov = components["schemas"]["MovimentoOut"];
export type Giorno = { data: string; totale_cent: number; movimenti: Mov[] };

/** Gruppi per giorno, dal più recente; dentro il giorno l'ordine dell'elenco resta quello ricevuto. */
export function raggruppaPerGiorno(movimenti: Mov[]): Giorno[] {
  const per = new Map<string, Giorno>();
  for (const m of movimenti) {
    const g = per.get(m.data) ?? { data: m.data, totale_cent: 0, movimenti: [] };
    g.totale_cent += m.importo_cent;
    g.movimenti.push(m);
    per.set(m.data, g);
  }
  return [...per.values()].sort((a, b) => b.data.localeCompare(a.data));
}

const SEMPLICE = /^\d+([.,]\d{1,2})?$/; // "12,50", "12.50", "12,5", "7"
const MIGLIAIA = /^\d{1,3}(\.\d{3})+(,\d{1,2})?$/; // "1.250,00"

/** Euro scritti dall'utente -> centesimi con segno (il segno lo decide Uscita/Entrata); null se non validi o zero (salvo ammettiZero: budget e obiettivi). */
export function centDaInput(testo: string, tipo: "uscita" | "entrata", ammettiZero = false): number | null {
  const t = testo.trim();
  const pulito = MIGLIAIA.test(t) ? t.replace(/\./g, "") : SEMPLICE.test(t) ? t : null;
  if (pulito === null) return null;
  const cent = Math.round(parseFloat(pulito.replace(",", ".")) * 100);
  if (cent === 0) return ammettiZero ? 0 : null;
  return tipo === "uscita" ? -cent : cent;
}

export function filtraTesto(movimenti: Mov[], q: string): Mov[] {
  const k = q.trim().toLowerCase();
  return k ? movimenti.filter((m) => m.descrizione.toLowerCase().includes(k)) : movimenti;
}
