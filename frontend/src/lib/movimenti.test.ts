import { describe, expect, it } from "vitest";
import { centDaInput, filtraTesto, raggruppaPerGiorno, type Mov } from "./movimenti";

const m = (id: number, data: string, descrizione: string, importo_cent: number): Mov => ({
  id, data, descrizione, importo_cent, tipo: "", categoria: "Spesa",
});

describe("raggruppaPerGiorno", () => {
  it("date decrescenti, totale per giorno, ordine interno conservato", () => {
    const g = raggruppaPerGiorno([m(1, "2026-12-01", "A", -1000), m(3, "2026-12-03", "B", -500), m(2, "2026-12-01", "C", 300)]);
    expect(g.map((x) => x.data)).toEqual(["2026-12-03", "2026-12-01"]);
    expect(g[1].totale_cent).toBe(-700);
    expect(g[1].movimenti.map((x) => x.id)).toEqual([1, 2]);
  });
  it("lista vuota", () => expect(raggruppaPerGiorno([])).toEqual([]));
});

describe("centDaInput", () => {
  it("con ammettiZero lo 0 è valido (budget, obiettivo); di default no (movimenti)", () => {
    expect(centDaInput("0,00", "entrata", true)).toBe(0);
    expect(centDaInput("0", "entrata", true)).toBe(0);
    expect(centDaInput("0,00", "entrata")).toBeNull();
    expect(centDaInput("abc", "entrata", true)).toBeNull();
  });
  it("uscita negativa, entrata positiva", () => {
    expect(centDaInput("12,50", "uscita")).toBe(-1250);
    expect(centDaInput("12,50", "entrata")).toBe(1250);
  });
  it("accetta punto, una cifra decimale e migliaia", () => {
    expect(centDaInput("12.50", "uscita")).toBe(-1250);
    expect(centDaInput("12,5", "uscita")).toBe(-1250);
    expect(centDaInput("1.250,00", "uscita")).toBe(-125000);
    expect(centDaInput("7", "uscita")).toBe(-700);
  });
  it("input non valido o zero: null", () => {
    for (const s of ["", "abc", "12,345", "-5", "0", "1,2,3", "12 €"]) expect(centDaInput(s, "uscita")).toBeNull();
  });
});

describe("filtraTesto", () => {
  const l = [m(1, "2026-12-01", "CONAD CITY", -1), m(2, "2026-12-01", "Lidl", -1)];
  it("senza distinguere maiuscole", () => expect(filtraTesto(l, "conad")).toEqual([l[0]]));
  it("testo vuoto: tutto", () => expect(filtraTesto(l, "  ")).toEqual(l));
});
