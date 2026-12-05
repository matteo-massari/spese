import { meseCorrente } from "./formato";

/** "AAAA-MM" valido e non nel passato (il backend non riscrive il passato). */
export const meseNonPassato = (m: string, oggi = meseCorrente()): boolean => /^\d{4}-(0[1-9]|1[0-2])$/.test(m) && m >= oggi;

/** Totale dei budget in vigore, limitato alle categorie del gruppo budget. */
export const totaleBudget = (righe: { categoria: string; importo_cent: number }[], categorie: string[]): number =>
  righe.filter((r) => categorie.includes(r.categoria)).reduce((s, r) => s + r.importo_cent, 0);

/** Centesimi -> testo per i campi importo, riletto da centDaInput. */
export const centInEuro = (cent: number): string => (cent / 100).toFixed(2).replace(".", ",");
