import type { RigaAndamento } from "./panoramica";

// Il backend tipizza questo report come dizionario generico: qui il formato reale.
export type RigaCategoria = { mese: string; categoria: string; gruppo: string; totale_cent: number };
export type Media = { entrate: number; uscite: number; risparmio: number };

/** Media (in centesimi) degli ultimi n mesi; con meno righe usa quelle che ci sono. Il mese `corrente`, parziale, e' escluso. */
export function mediaUltimi(righe: RigaAndamento[], n: number, corrente?: string): Media {
  const u = righe.filter((r) => r.mese !== corrente).slice(-n);
  const m = (f: (r: RigaAndamento) => number) => (u.length ? Math.round(u.reduce((t, r) => t + f(r), 0) / u.length) : 0);
  return { entrate: m((r) => r.entrate_cent), uscite: m((r) => r.uscite_cent), risparmio: m((r) => r.risparmio_cent) };
}

/** Mesi in cui il risparmio ha raggiunto l'obiettivo, sul totale dei mesi che ne hanno uno. Il mese `corrente`, parziale, e' escluso. */
export function mesiSopraObiettivo(righe: RigaAndamento[], corrente?: string): { k: number; n: number } {
  const con = righe.filter((r) => r.obiettivo_cent && r.mese !== corrente);
  return { k: con.filter((r) => r.risparmio_cent >= r.obiettivo_cent!).length, n: con.length };
}

/** Una riga per mese, una chiave per categoria, in euro: le uscite diventano positive, le entrate restano fuori. */
export type RigaPivot = Record<string, number | string>;
export function pivotCategorie(righe: RigaCategoria[]): RigaPivot[] {
  const per = new Map<string, RigaPivot>();
  for (const r of righe) {
    if (r.gruppo === "entrata") continue;
    const riga = per.get(r.mese) ?? { mese: r.mese };
    riga[r.categoria] = ((riga[r.categoria] as number) ?? 0) - r.totale_cent / 100;
    per.set(r.mese, riga);
  }
  return [...per.values()];
}
