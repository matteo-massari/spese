import { describe, expect, it } from "vitest";
import { centInEuro, meseNonPassato, totaleBudget } from "./impostazioni";

describe("meseNonPassato", () => {
  it("accetta il mese corrente e i futuri", () => {
    expect(meseNonPassato("2026-12", "2026-12")).toBe(true);
    expect(meseNonPassato("2027-01", "2026-12")).toBe(true);
  });
  it("rifiuta il passato, il vuoto e i formati sbagliati", () => {
    expect(meseNonPassato("2026-11", "2026-12")).toBe(false);
    expect(meseNonPassato("", "2026-12")).toBe(false);
    expect(meseNonPassato("2027-13", "2026-12")).toBe(false);
    expect(meseNonPassato("2027-1", "2026-12")).toBe(false);
  });
});

describe("totaleBudget", () => {
  const righe = [
    { categoria: "Spesa", importo_cent: 40000 },
    { categoria: "Svago", importo_cent: 10050 },
    { categoria: "Altro", importo_cent: 999 },
  ];
  it("somma solo le categorie del gruppo budget", () => expect(totaleBudget(righe, ["Spesa", "Svago", "Casa"])).toBe(50050));
  it("vuoto", () => expect(totaleBudget([], ["Spesa"])).toBe(0));
});

describe("centInEuro", () => {
  it("virgola e due decimali, senza migliaia", () => {
    expect(centInEuro(1250)).toBe("12,50");
    expect(centInEuro(200000)).toBe("2000,00");
    expect(centInEuro(0)).toBe("0,00");
  });
});
