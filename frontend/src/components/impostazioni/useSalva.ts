import { useModifica, type Ambito } from "../../api/queries";
import { conAvviso } from "../../lib/conAvviso";
import { useToast } from "../ui/Toast";

/** Salva con toast "Salvato" o il messaggio del backend: il toast parte dentro `mutationFn`, quindi sopravvive al rimontaggio della riga. */
export function useSalva<V, R>(ambito: Ambito, fn: (v: V) => Promise<R>) {
  const avvisa = useToast();
  const m = useModifica(ambito, conAvviso(avvisa, fn, () => "Salvato"));
  // errore silenzioso nel callback: l'avviso c'è già, qui serve solo evitare l'unhandled rejection
  return { salva: (v: V, dopo?: (r: R) => void) => m.mutate(v, { onSuccess: dopo, onError: () => {} }), inCorso: m.isPending, errore: m.error?.message };
}
