import { useState } from "react";
import { api, dati } from "../../api/client";
import { useModifica } from "../../api/queries";
import { euro } from "../../lib/formato";
import { conAvviso } from "../../lib/conAvviso";
import { centDaInput, type Mov } from "../../lib/movimenti";
import type { components } from "../../api/schema";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Sheet } from "../ui/Sheet";
import { useToast } from "../ui/Toast";
import { CampoImporto, type Segno } from "./CampoImporto";
import { SceltaCategoria } from "./SceltaCategoria";
import { StoricoModifiche } from "./StoricoModifiche";

type Patch = components["schemas"]["MovimentoPatch"];
const comeInput = (cent: number) => (Math.abs(cent) / 100).toFixed(2).replace(".", ",");

/** Pannello di un movimento: categoria (si salva subito), modifica dei campi, storico, elimina con conferma. */
export function DettaglioMovimento({ m, onChiudi }: { m: Mov; onChiudi: () => void }) {
  const avvisa = useToast();
  const [descrizione, setDescrizione] = useState(m.descrizione);
  const [data, setData] = useState(m.data);
  const [segno, setSegno] = useState<Segno>(m.importo_cent < 0 ? "uscita" : "entrata");
  const [importo, setImporto] = useState(comeInput(m.importo_cent));
  const [errore, setErrore] = useState<string>();
  const [conferma, setConferma] = useState(false);

  // Gli avvisi partono dal mutationFn: il pannello puo' smontarsi prima della fine della mutation.
  const patchare = (body: Patch) => dati(api.PATCH("/api/movimenti/{id}", { params: { path: { id: m.id } }, body }));
  const modifica = useModifica("movimenti", conAvviso(avvisa, patchare, (b: Patch) => (b.categoria ? `Categoria: ${b.categoria}` : "Movimento aggiornato")));
  const elimina = useModifica("movimenti", conAvviso(avvisa, () => dati(api.DELETE("/api/movimenti/{id}", { params: { path: { id: m.id } } })), () => "Movimento eliminato"));

  const salva = () => {
    const cent = centDaInput(importo, segno);
    if (!descrizione.trim() || !data) return setErrore("Descrizione e data sono obbligatorie.");
    if (cent === null) return setErrore("Importo non valido: scrivi per esempio 12,50.");
    setErrore(undefined);
    const patch: Patch = {};
    if (descrizione.trim() !== m.descrizione) patch.descrizione = descrizione.trim();
    if (data !== m.data) patch.data = data;
    if (cent !== m.importo_cent) patch.importo_cent = cent;
    if (Object.keys(patch).length === 0) return avvisa("Nessuna modifica da salvare.");
    modifica.mutate(patch);
  };

  return (
    <Sheet aperto onCambia={(a) => !a && onChiudi()} titolo="Movimento" descrizione={`${m.descrizione}, ${euro(m.importo_cent)}`}>
      <div className="grid gap-6">
        <SceltaCategoria
          etichetta="Categoria"
          valore={m.categoria ?? undefined}
          onCambia={(c) => c !== m.categoria && modifica.mutate({ categoria: c })}
        />
        <form
          className="grid gap-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            salva();
          }}
        >
          <Input etichetta="Descrizione" value={descrizione} onChange={(e) => setDescrizione(e.target.value)} />
          <Input etichetta="Data" type="date" value={data} onChange={(e) => setData(e.target.value)} />
          <CampoImporto segno={segno} onSegno={setSegno} valore={importo} onValore={setImporto} />
          {errore && (
            <p role="alert" className="text-sm text-rosso">
              {errore}
            </p>
          )}
          <Button type="submit" caricamento={modifica.isPending}>
            Salva modifiche
          </Button>
        </form>
        <StoricoModifiche id={m.id} />
        {conferma ? (
          <div role="alertdialog" aria-label="Conferma eliminazione" className="grid gap-3 rounded-xl bg-rosso-tenue p-4">
            <p className="text-[15px]">Eliminare questo movimento? Non si può annullare.</p>
            <div className="grid grid-cols-2 gap-2">
              <Button variante="secondario" onClick={() => setConferma(false)}>
                Annulla
              </Button>
              <Button variante="pericolo" caricamento={elimina.isPending} onClick={() => elimina.mutate(undefined, { onSuccess: onChiudi })}>
                Elimina
              </Button>
            </div>
          </div>
        ) : (
          <Button variante="fantasma" className="text-rosso" onClick={() => setConferma(true)}>
            Elimina movimento
          </Button>
        )}
      </div>
    </Sheet>
  );
}
