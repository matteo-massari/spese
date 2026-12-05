import { useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { impostaBudget, useBudget, useCategorie, useStoricoBudget } from "../../api/queries";
import { euro, meseCorrente, meseLabel } from "../../lib/formato";
import { centInEuro, totaleBudget } from "../../lib/impostazioni";
import { centDaInput } from "../../lib/movimenti";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Sheet } from "../ui/Sheet";
import { Caricamento, Sezione } from "./Sezione";
import { useSalva } from "./useSalva";

function Storico({ categoria, onChiudi }: { categoria: string | null; onChiudi: () => void }) {
  const q = useStoricoBudget(categoria);
  const punti = [...(q.data ?? [])].reverse().map((b) => ({ mese: meseLabel(b.dal_mese.slice(0, 7)), euro: b.importo_cent / 100 }));
  return (
    <Sheet aperto={!!categoria} onCambia={(a) => !a && onChiudi()} titolo={`Storico ${categoria ?? ""}`} descrizione="Il budget cambia dal mese indicato e resta fino alla modifica successiva.">
      {!q.data ? (
        <Caricamento errore={q.isError} />
      ) : (
        <div className="grid gap-4">
          <div className="h-40" role="img" aria-label={`Andamento del budget ${categoria}: ${q.data.map((b) => `${meseLabel(b.dal_mese.slice(0, 7))} ${euro(b.importo_cent)}`).join(", ")}`}>
            <ResponsiveContainer>
              <LineChart data={punti} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="var(--linea)" vertical={false} />
                <XAxis dataKey="mese" tick={{ fill: "var(--testo-3)", fontSize: 12 }} stroke="var(--linea)" />
                <YAxis width={44} tick={{ fill: "var(--testo-3)", fontSize: 12 }} stroke="var(--linea)" />
                <Tooltip formatter={(v) => euro(Number(v) * 100)} contentStyle={{ background: "var(--superficie)", border: "1px solid var(--linea)", borderRadius: 12 }} />
                <Line type="stepAfter" dataKey="euro" stroke="var(--accento)" strokeWidth={2} dot={{ r: 3, fill: "var(--accento)" }} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <ul className="divide-y divide-linea">
            {q.data.map((b) => (
              <li key={b.dal_mese} className="flex justify-between py-2 text-[15px]">
                <span>da {meseLabel(b.dal_mese.slice(0, 7))}</span>
                <span className="tabular-nums">{euro(b.importo_cent)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Sheet>
  );
}

function Riga({ categoria, cent, onStorico }: { categoria: string; cent: number; onStorico: () => void }) {
  const [testo, setTesto] = useState(centInEuro(cent));
  const { salva, inCorso } = useSalva("budget", impostaBudget);
  const nuovo = centDaInput(testo, "entrata", true);
  const modificato = nuovo !== null && nuovo !== cent;
  return (
    <li className="grid grid-cols-[1fr_auto] items-start gap-x-3 gap-y-1 py-2 sm:grid-cols-[1fr_9rem_auto] sm:items-center">
      <button type="button" onClick={onStorico} aria-label={`Storico del budget ${categoria}`} className="col-span-2 min-h-11 rounded-lg text-left sm:col-span-1 text-[15px] font-medium underline-offset-4 hover:underline">
        {categoria}
      </button>
      <Input etichetta={`Budget mensile ${categoria} (€)`} etichettaNascosta className="text-right tabular-nums" inputMode="decimal" autoComplete="off" value={testo} onChange={(e) => setTesto(e.target.value)} errore={nuovo === null ? "Importo non valido" : undefined} />
      <Button misura="md" variante="secondario" disabled={!modificato} caricamento={inCorso} onClick={() => nuovo !== null && salva({ categoria, importo_cent: nuovo })} aria-label={`Salva budget ${categoria} da questo mese`}>
        Salva
      </Button>
    </li>
  );
}

export function Budget() {
  const oggi = meseCorrente();
  const budget = useBudget(oggi);
  const categorie = useCategorie();
  const [aperta, setAperta] = useState<string | null>(null);
  const nomi = (categorie.data ?? []).filter((c) => c.gruppo === "budget").map((c) => c.nome);
  const importi = new Map((budget.data ?? []).map((b) => [b.categoria, b.importo_cent]));
  return (
    <Sezione id="budget" titolo="Budget">
      {!budget.data || !categorie.data ? (
        <Caricamento errore={budget.isError || categorie.isError} />
      ) : (
        <>
          <p className="text-sm text-testo-2">Le modifiche valgono da {meseLabel(oggi)} in poi. I mesi passati non cambiano. Tocca una categoria per vederne lo storico.</p>
          <ul className="divide-y divide-linea">
            {/* key con il valore: dopo il salvataggio la riga riparte dal valore del server */}
            {nomi.map((n) => (
              <Riga key={`${n}-${importi.get(n) ?? 0}`} categoria={n} cent={importi.get(n) ?? 0} onStorico={() => setAperta(n)} />
            ))}
          </ul>
          <p className="flex justify-between border-t border-linea pt-4 text-[15px] font-semibold">
            <span>Totale mensile</span>
            <span className="tabular-nums">{euro(totaleBudget(budget.data, nomi))}</span>
          </p>
        </>
      )}
      <Storico categoria={aperta} onChiudi={() => setAperta(null)} />
    </Sezione>
  );
}
