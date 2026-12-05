import { describe, expect, it } from "vitest";
import { euro, meseCorrente, meseLabel, mesePrecedente, meseSuccessivo } from "./formato";

const it_ = (n: number) =>
  new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", useGrouping: "always" }).format(n);

describe("euro", () => {
  it("formatta i centesimi in it-IT", () => {
    expect(euro(-125050)).toBe(it_(-1250.5));
    expect(euro(-125050)).toMatch(/^-1\.250,50\s€$/);
  });
  it("zero", () => expect(euro(0)).toMatch(/^0,00\s€$/));
});

describe("mesi", () => {
  it("etichetta", () => expect(meseLabel("2026-11")).toBe("novembre 2026"));
  it("precedente attraversa l'anno", () => expect(mesePrecedente("2026-01")).toBe("2025-12"));
  it("successivo attraversa l'anno", () => expect(meseSuccessivo("2026-12")).toBe("2027-01"));
  it("corrente", () => expect(meseCorrente(new Date(2026, 11, 5))).toBe("2026-12"));
});
