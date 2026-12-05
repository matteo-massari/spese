import { describe, expect, it, vi } from "vitest";
import { conAvviso } from "./conAvviso";

describe("conAvviso", () => {
  it("avvisa a successo, con il risultato intatto, senza che nessun componente aspetti", async () => {
    const avvisa = vi.fn();
    const f = conAvviso(avvisa, async (c: string) => c.length, (c) => `Categoria: ${c}`);
    expect(await f("Auto")).toBe(4);
    expect(avvisa).toHaveBeenCalledWith("Categoria: Auto");
  });
  it("avvisa l'errore e lo rilancia", async () => {
    const avvisa = vi.fn();
    const f = conAvviso(avvisa, async () => { throw new Error("Movimento non trovato"); }, () => "ok");
    await expect(f(1)).rejects.toThrow("Movimento non trovato");
    expect(avvisa).toHaveBeenCalledWith("Movimento non trovato", "errore");
  });
});
