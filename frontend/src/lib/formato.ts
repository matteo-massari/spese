// it-IT di default non raggruppa le migliaia sotto 10.000 ("1250,50"): forziamo "1.250,50".
// Importi in centesimi interi (come dal backend), mesi come "AAAA-MM".
const eur = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", useGrouping: "always" });
const mese = new Intl.DateTimeFormat("it-IT", { month: "long", year: "numeric" });

export const euro = (cent: number): string => eur.format(cent / 100);

const aData = (m: string) => {
  const [a, mm] = m.split("-").map(Number);
  return new Date(a, mm - 1, 1);
};
const daData = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const sposta = (m: string, n: number) => {
  const d = aData(m);
  d.setMonth(d.getMonth() + n);
  return daData(d);
};

export const meseLabel = (m: string): string => mese.format(aData(m));
export const meseCorrente = (oggi: Date = new Date()): string => daData(oggi);
export const mesePrecedente = (m: string): string => sposta(m, -1);
export const meseSuccessivo = (m: string): string => sposta(m, 1);
