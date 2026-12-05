import { Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { aggiornaRegola, creaRegola, eliminaRegola, useAnteprimaRegola, useCategorie, useRegole } from "../../api/queries";
import type { components } from "../../api/schema";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { Sheet } from "../ui/Sheet";
import { Caricamento, Sezione } from "./Sezione";
import { useSalva } from "./useSalva";

type Regola = components["schemas"]["RegolaOut"];

function useDebounce<T>(v: T, ms: number) {
  const [d, setD] = useState(v);
  useEffect(() => {
    const t = setTimeout(() => setD(v), ms);
    return () => clearTimeout(t);
  }, [v, ms]);
  return d;
}

function Modulo({ regola, onFatto }: { regola: Regola | null; onFatto: () => void }) {
  const categorie = useCategorie().data ?? [];
  const [pattern, setPattern] = useState(regola?.pattern ?? "");
  const [categoria, setCategoria] = useState(regola?.categoria ?? "");
  const [priorita, setPriorita] = useState(String(regola?.priorita ?? 100));
  const anteprima = useAnteprimaRegola(useDebounce(pattern.trim(), 300));
  const crea = useSalva("regole", creaRegola);
  const aggiorna = useSalva("regole", aggiornaRegola);
  const errore = crea.errore ?? aggiorna.errore;
  const p = Number(priorita);
  const valida = !!pattern.trim() && !!categoria && priorita !== "" && Number.isInteger(p);
  const n = anteprima.data?.corrispondenze;
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valida) return;
        const body = { pattern: pattern.trim(), categoria, priorita: p };
        regola ? aggiorna.salva({ id: regola.id, body }, onFatto) : crea.salva(body, onFatto);
      }}
    >
      <Input etichetta="Parola dell'esercente" placeholder="ESSELUNGA" autoComplete="off" value={pattern} onChange={(e) => setPattern(e.target.value)} aiuto="Parola intera, maiuscole e minuscole non contano." />
      <p className="min-h-5 text-sm text-testo-2" aria-live="polite">
        {pattern.trim() && n !== undefined && `Corrisponde a ${n} ${n === 1 ? "movimento" : "movimenti"}`}
      </p>
      <Select etichetta="Categoria" valore={categoria || undefined} opzioni={categorie.map((c) => ({ valore: c.nome, testo: c.nome }))} onCambia={setCategoria} />
      <Input etichetta="Priorità" type="number" inputMode="numeric" min={0} value={priorita} onChange={(e) => setPriorita(e.target.value)} aiuto="Vince il numero più basso." />
      {errore && (
        <p role="alert" className="text-sm text-rosso">
          {errore}
        </p>
      )}
      <Button type="submit" disabled={!valida} caricamento={crea.inCorso || aggiorna.inCorso}>
        Salva regola
      </Button>
    </form>
  );
}

export function Regole() {
  const q = useRegole();
  const [modulo, setModulo] = useState<{ regola: Regola | null } | null>(null);
  const [daEliminare, setDaEliminare] = useState<Regola | null>(null);
  const elimina = useSalva("regole", eliminaRegola);
  return (
    <Sezione id="regole" titolo="Regole esercenti">
      {!q.data ? (
        <Caricamento errore={q.isError} />
      ) : (
        <>
          <p className="text-sm text-testo-2">Assegnano la categoria ai movimenti nuovi in base all'esercente. Si applicano in ordine di priorità.</p>
          <ul className="divide-y divide-linea">
            {q.data.map((r) => (
              <li key={r.id} className="flex items-center gap-2 py-1.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-medium">{r.pattern}</p>
                  <p className="text-sm text-testo-2">
                    {r.categoria} · priorità {r.priorita}
                  </p>
                </div>
                <Button variante="fantasma" misura="icona" aria-label={`Modifica la regola ${r.pattern}`} onClick={() => setModulo({ regola: r })}>
                  <Pencil className="size-[18px]" aria-hidden />
                </Button>
                <Button variante="fantasma" misura="icona" aria-label={`Elimina la regola ${r.pattern}`} onClick={() => setDaEliminare(r)}>
                  <Trash2 className="size-[18px]" aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
          <Button variante="secondario" className="justify-self-start" onClick={() => setModulo({ regola: null })}>
            <Plus className="size-4" aria-hidden /> Nuova regola
          </Button>
        </>
      )}
      <Sheet aperto={!!modulo} onCambia={(a) => !a && setModulo(null)} titolo={modulo?.regola ? "Modifica regola" : "Nuova regola"}>
        {modulo && <Modulo key={modulo.regola?.id ?? "nuova"} regola={modulo.regola} onFatto={() => setModulo(null)} />}
      </Sheet>
      <Sheet aperto={!!daEliminare} onCambia={(a) => !a && setDaEliminare(null)} titolo="Eliminare la regola?" descrizione={daEliminare ? `"${daEliminare.pattern}" non assegnerà più la categoria ai movimenti nuovi. Quelli già registrati non cambiano.` : undefined}>
        {elimina.errore && (
          <p role="alert" className="mb-3 text-sm text-rosso">
            {elimina.errore}
          </p>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Button variante="secondario" onClick={() => setDaEliminare(null)}>
            Annulla
          </Button>
          <Button variante="pericolo" caricamento={elimina.inCorso} onClick={() => daEliminare && elimina.salva(daEliminare.id, () => setDaEliminare(null))}>
            Elimina
          </Button>
        </div>
      </Sheet>
    </Sezione>
  );
}
