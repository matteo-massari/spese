import { describe, expect, it } from "vitest";
import { dati, ErroreApi } from "./client";

const risposta = { response: new Response() };

describe("dati", () => {
  it("fetch fallita: errore italiano chiaro", async () => {
    const p = Promise.reject(new TypeError("Failed to fetch"));
    await expect(dati(p)).rejects.toThrow(new ErroreApi("Connessione al server non riuscita. Riprova tra poco."));
  });
  it("HTML al posto di JSON: stesso messaggio, non 'Unexpected token <'", async () => {
    const p = Promise.reject(new SyntaxError("Unexpected token '<', \"<!doctype \"... is not valid JSON"));
    await expect(dati(p)).rejects.toThrow("Connessione al server non riuscita");
  });
  it("l'errore del backend resta quello del backend", async () => {
    const p = Promise.resolve({ error: { detail: "Movimento non trovato" }, response: new Response(null, { status: 404 }) });
    await expect(dati(p)).rejects.toThrow("Movimento non trovato");
  });
  it("successo: restituisce i dati", async () => {
    expect(await dati(Promise.resolve({ data: 7, ...risposta }))).toBe(7);
  });
});
