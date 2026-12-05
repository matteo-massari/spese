import { describe, expect, it } from "vitest";
import { mediaUltimi, mesiSopraObiettivo, pivotCategorie } from "./andamento";

const r = (mese: string, e: number, u: number, ob: number | null) => ({ mese, entrate_cent: e, uscite_cent: u, risparmio_cent: e - u, obiettivo_cent: ob });
const righe = [r("2026-09", 100000, 90000, 50000), r("2026-10", 200000, 150000, 50000), r("2026-11", 200000, 100000, 50000), r("2026-12", 300000, 150000, null)];

describe("mediaUltimi", () => {
  it("media dei mesi piu recenti", () =>
    expect(mediaUltimi(righe, 3)).toEqual({ entrate: 233333, uscite: 133333, risparmio: 100000 }));
  it("con meno righe usa quelle disponibili", () =>
    expect(mediaUltimi(righe.slice(0, 2), 3)).toEqual({ entrate: 150000, uscite: 120000, risparmio: 30000 }));
  it("senza righe: zeri", () => expect(mediaUltimi([], 3)).toEqual({ entrate: 0, uscite: 0, risparmio: 0 }));
});

describe("mesiSopraObiettivo", () => {
  it("conta solo i mesi con obiettivo; raggiungerlo conta", () =>
    expect(mesiSopraObiettivo(righe)).toEqual({ k: 2, n: 3 }));
  it("vuoto", () => expect(mesiSopraObiettivo([])).toEqual({ k: 0, n: 0 }));
});

describe("pivotCategorie", () => {
  const c = [
    { mese: "2026-11", categoria: "Spesa", gruppo: "spesa", totale_cent: -30000 },
    { mese: "2026-11", categoria: "Stipendio", gruppo: "entrata", totale_cent: 200000 },
    { mese: "2026-12", categoria: "Spesa", gruppo: "spesa", totale_cent: -1000 },
    { mese: "2026-12", categoria: "Svago", gruppo: "spesa", totale_cent: -500 },
  ];
  it("una riga per mese, uscite positive in euro, entrate escluse", () =>
    expect(pivotCategorie(c)).toEqual([{ mese: "2026-11", Spesa: 300 }, { mese: "2026-12", Spesa: 10, Svago: 5 }]));
});

describe("mese in corso escluso", () => {
  // righe ha dicembre con risparmio 150000 e obiettivo null: lo rendo parziale con obiettivo alto
  const conCorrente = [...righe.slice(0, 3), r("2026-12", 5000, 90000, 50000)];
  it("mediaUltimi ignora il mese corrente", () =>
    expect(mediaUltimi(conCorrente, 3, "2026-12")).toEqual({ entrate: 166667, uscite: 113333, risparmio: 53333 }));
  it("mesiSopraObiettivo: il mese corrente non entra in n", () =>
    expect(mesiSopraObiettivo(conCorrente, "2026-12")).toEqual({ k: 2, n: 3 }));
});
