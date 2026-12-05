type Avvisa = (testo: string, tono?: "ok" | "errore") => void;

/**
 * Avvolge il `mutationFn`: l'avviso parte appena la richiesta finisce, prima dell'invalidazione
 * e senza dipendere dal componente che chiama, che puo' smontarsi quando il movimento esce dalla lista.
 */
export const conAvviso =
  <V, R>(avvisa: Avvisa, fn: (v: V) => Promise<R>, ok: (v: V) => string) =>
  async (v: V): Promise<R> => {
    try {
      const r = await fn(v);
      avvisa(ok(v));
      return r;
    } catch (e) {
      avvisa(e instanceof Error ? e.message : "Qualcosa è andato storto. Riprova.", "errore");
      throw e;
    }
  };
