import { describe, expect, it } from "vitest";
import { giorniAlloStipendio, saldoPrevisto, stipendioAtteso, type Report } from "./panoramica";

describe("giorniAlloStipendio", () => {
  it("prima del giorno di stipendio", () => expect(giorniAlloStipendio(new Date(2026, 11, 5), 13)).toBe(8));
  it("dopo: va al mese dopo", () => expect(giorniAlloStipendio(new Date(2026, 11, 20), 13)).toBe(24));
  it("mese corto: 31 diventa il 28 febbraio", () => expect(giorniAlloStipendio(new Date(2027, 1, 10), 31)).toBe(18));
  it("oggi e' il giorno: 0", () => expect(giorniAlloStipendio(new Date(2026, 11, 13), 13)).toBe(0));
});

const riga = (categoria: string, speso_cent: number, budget_cent: number) => ({
  categoria, speso_cent, budget_cent, resta_cent: budget_cent - speso_cent, pct: 0, stato: "verde" as const,
});
const base: Report = {
  righe: [riga("Spesa", 50000, 80000)], totale_speso_cent: 50000, totale_budget_cent: 80000, fuori: {},
  entrate: { Stipendio: 200000 }, saldo_cent: 0, giorni_passati: 10, giorni: 30,
};

describe("saldoPrevisto", () => {
  it("entrate meno il budget intero, non la spesa a oggi", () => expect(saldoPrevisto(base, 0)).toBe(120000));
  it("senza stipendio usa quello del mese prima e sottrae i fuori budget", () =>
    expect(
      saldoPrevisto(
        { ...base, entrate: {}, fuori: { X: 5000 }, righe: [riga("Affitto", 70000, 70000), riga("Spesa", 10000, 30000)] },
        200000,
      ),
    ).toBe(95000));
  it("se hai sforato una categoria conta la spesa reale", () =>
    expect(saldoPrevisto({ ...base, righe: [riga("Svago", 17000, 8000)] }, 0)).toBe(200000 - 17000));
  it("lo stipendio gia arrivato non si somma due volte", () => expect(saldoPrevisto(base, 999)).toBe(120000));
});

describe("stipendioAtteso", () => {
  const con = (stipendio?: number): Report => ({ ...base, entrate: stipendio === undefined ? {} : { Stipendio: stipendio } });
  it("a gennaio, con la tredicesima di dicembre (4.000) e novembre (2.000), assume 2.000", () =>
    expect(stipendioAtteso([con(400000), con(200000)])).toBe(200000));
  it("con un solo mese disponibile usa quello", () => expect(stipendioAtteso([con(200000), con()])).toBe(200000));
  it("senza stipendi, o senza report, 0", () => {
    expect(stipendioAtteso([con(), undefined])).toBe(0);
    expect(stipendioAtteso([])).toBe(0);
  });
});
