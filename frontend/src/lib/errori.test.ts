import { describe, expect, it } from "vitest";
import { messaggioErrore } from "./errori";

describe("messaggioErrore", () => {
  it("stringa: la stringa stessa (anche con il numero di riga del CSV)", () => {
    expect(messaggioErrore("riga 3: importo non valido: 'x'")).toBe("riga 3: importo non valido: 'x'");
  });
  it("categorie sconosciute", () => {
    expect(messaggioErrore({ categorie_sconosciute: ["Sport", "Gatti"] })).toBe(
      "Categorie sconosciute: Sport, Gatti. Aggiungile in Impostazioni.",
    );
  });
  it("lista di errori Pydantic: campo: messaggio", () => {
    expect(
      messaggioErrore([
        { loc: ["body", "importo_cent"], msg: "Field required" },
        { loc: ["body", "data"], msg: "Input should be a valid date" },
      ]),
    ).toBe("importo_cent: Field required. data: Input should be a valid date");
  });
  it("qualsiasi altro valore", () => {
    for (const v of [undefined, null, 42, {}, []]) expect(messaggioErrore(v)).toBe("Errore imprevisto");
  });
});
