import { useState } from "react";
import { api, dati } from "../../api/client";
import { useModifica } from "../../api/queries";
import { centDaInput } from "../../lib/movimenti";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Sheet } from "../ui/Sheet";
import { useToast } from "../ui/Toast";
import { CampoImporto, type Segno } from "./CampoImporto";
import { SceltaCategoria, VUOTA } from "./SceltaCategoria";

const oggi = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

type Riga = { data: string; descrizione: string; tipo: string; importo_cent: number; categoria?: string };

/** Form di nuovo movimento. `onCreato` riceve la data, così la pagina può mostrare il mese giusto. */
export function NuovoMovimento({ onChiudi, onCreato }: { onChiudi: () => void; onCreato: (data: string) => void }) {
  const avvisa = useToast();
  const [data, setData] = useState(oggi);
  const [descrizione, setDescrizione] = useState("");
  const [segno, setSegno] = useState<Segno>("uscita");
  const [importo, setImporto] = useState("");
  const [categoria, setCategoria] = useState(VUOTA);
  const [errore, setErrore] = useState<string>();
  const [doppione, setDoppione] = useState<Riga>();

  const invia = useModifica("movimenti", ({ riga, forza }: { riga: Riga; forza: boolean }) =>
    dati(api.POST("/api/movimenti", { body: { movimenti: [riga], forza } })),
  );
  const manda = (riga: Riga, forza: boolean) =>
    invia.mutate(
      { riga, forza },
      {
        onSuccess: (esito) => {
          if (esito.saltati.length > 0) return setDoppione(riga);
          avvisa("Movimento aggiunto");
          onCreato(riga.data);
          onChiudi();
        },
        onError: (e) => setErrore(e.message),
      },
    );

  const invio = () => {
    const cent = centDaInput(importo, segno);
    if (!descrizione.trim() || !data) return setErrore("Descrizione e data sono obbligatorie.");
    if (cent === null) return setErrore("Importo non valido: scrivi per esempio 12,50.");
    setErrore(undefined);
    manda({ data, descrizione: descrizione.trim(), tipo: "", importo_cent: cent, ...(categoria !== VUOTA && { categoria }) }, false);
  };

  return (
    <Sheet aperto onCambia={(a) => !a && onChiudi()} titolo="Nuovo movimento">
      {doppione ? (
        <div className="grid gap-4">
          <p role="alert" className="text-[15px]">
            Esiste già un movimento con la stessa data, descrizione e importo. Inserire comunque?
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button variante="secondario" onClick={() => setDoppione(undefined)}>
              Annulla
            </Button>
            <Button caricamento={invia.isPending} onClick={() => manda(doppione, true)}>
              Inserisci comunque
            </Button>
          </div>
          {errore && <p role="alert" className="text-sm text-rosso">{errore}</p>}
        </div>
      ) : (
        <form
          className="grid gap-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            invio();
          }}
        >
          <Input etichetta="Data" type="date" value={data} onChange={(e) => setData(e.target.value)} />
          <Input etichetta="Descrizione" autoComplete="off" placeholder="Per esempio CONAD" value={descrizione} onChange={(e) => setDescrizione(e.target.value)} />
          <CampoImporto segno={segno} onSegno={setSegno} valore={importo} onValore={setImporto} />
          <div className="grid gap-2">
            <SceltaCategoria etichetta="Categoria (facoltativa)" valore={categoria} onCambia={setCategoria} vuota="Nessuna: usa le regole" />
            <p className="text-sm text-testo-3">Lascia vuoto per usare le regole.</p>
          </div>
          {errore && (
            <p role="alert" className="text-sm text-rosso">
              {errore}
            </p>
          )}
          <Button type="submit" caricamento={invia.isPending}>
            Aggiungi
          </Button>
        </form>
      )}
    </Sheet>
  );
}
