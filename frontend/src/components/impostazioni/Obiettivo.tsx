import { useState } from "react";
import { impostaObiettivo, useObiettivi } from "../../api/queries";
import { euro, meseCorrente, meseLabel } from "../../lib/formato";
import { meseNonPassato } from "../../lib/impostazioni";
import { centDaInput } from "../../lib/movimenti";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Caricamento, Sezione } from "./Sezione";
import { useSalva } from "./useSalva";

export function Obiettivo() {
  const q = useObiettivi();
  const oggi = meseCorrente();
  const [mese, setMese] = useState(oggi);
  const [importo, setImporto] = useState("");
  const { salva, inCorso } = useSalva("obiettivi", impostaObiettivo);
  const cent = centDaInput(importo, "entrata", true);
  const erroreMese = meseNonPassato(mese, oggi) ? undefined : "Scegli il mese corrente o uno futuro.";
  const erroreImporto = importo && (cent === null || cent < 0) ? "Scrivi un importo valido, per esempio 500" : undefined;
  const righe = q.data ?? []; // dal più recente
  const vigore = righe.find((o) => o.dal_mese.slice(0, 7) <= oggi);

  return (
    <Sezione id="obiettivo" titolo="Obiettivo di risparmio" aperta>
      {!q.data ? (
        <Caricamento errore={q.isError} />
      ) : (
        <>
          <div>
            <p className="text-sm text-testo-2">In vigore</p>
            <p className="text-2xl font-semibold tabular-nums">{vigore ? euro(vigore.risparmio_cent) : "Nessun obiettivo"}</p>
            {vigore && <p className="text-sm text-testo-3">al mese, da {meseLabel(vigore.dal_mese.slice(0, 7))}</p>}
          </div>
          <form
            className="grid items-start gap-4 sm:grid-cols-[1fr_1fr_auto]"
            onSubmit={(e) => {
              e.preventDefault();
              if (erroreMese || cent === null || cent < 0) return;
              salva({ dal_mese: mese, risparmio_cent: cent }, () => setImporto(""));
            }}
          >
            <Input etichetta="Nuovo obiettivo (€)" inputMode="decimal" autoComplete="off" placeholder="500" value={importo} onChange={(e) => setImporto(e.target.value)} errore={erroreImporto} />
            <Input etichetta="Da" type="month" min={oggi} value={mese} onChange={(e) => setMese(e.target.value)} errore={erroreMese} />
            <Button type="submit" className="sm:mt-7" caricamento={inCorso} disabled={!!erroreMese || cent === null || cent < 0}>
              Imposta
            </Button>
          </form>
          {righe.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-medium text-testo-2">Storico</h3>
              <ul className="divide-y divide-linea">
                {righe.map((o) => (
                  <li key={o.dal_mese} className="flex justify-between py-2.5 text-[15px]">
                    <span>da {meseLabel(o.dal_mese.slice(0, 7))}</span>
                    <span className="tabular-nums">{euro(o.risparmio_cent)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </Sezione>
  );
}
