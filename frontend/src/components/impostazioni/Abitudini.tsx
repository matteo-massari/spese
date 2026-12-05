import { useState } from "react";
import { aggiornaImpostazioni, useCategorie, useImpostazioni } from "../../api/queries";
import type { components } from "../../api/schema";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { cx } from "../ui/cx";
import { Caricamento, Sezione } from "./Sezione";
import { useSalva } from "./useSalva";

type Imp = components["schemas"]["Impostazioni"];

function Modulo({ iniziale, categorie }: { iniziale: Imp; categorie: string[] }) {
  const [v, setV] = useState({ ...iniziale, giorno: String(iniziale.giorno_stipendio), pasti: String(iniziale.limite_pasti_fuori_settimana) });
  const { salva, inCorso } = useSalva("impostazioni", aggiornaImpostazioni);
  const giorno = Number(v.giorno);
  const pasti = Number(v.pasti);
  const okGiorno = Number.isInteger(giorno) && giorno >= 1 && giorno <= 31;
  const okPasti = v.pasti !== "" && Number.isInteger(pasti) && pasti >= 0 && pasti <= 14;
  const alterna = (c: string) =>
    setV({ ...v, categorie_osservate: v.categorie_osservate.includes(c) ? v.categorie_osservate.filter((x) => x !== c) : [...v.categorie_osservate, c] });
  return (
    <form
      className="grid gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (okGiorno && okPasti)
          salva({ giorno_stipendio: giorno, soglia_arancio_pct: v.soglia_arancio_pct, limite_pasti_fuori_settimana: pasti, categorie_osservate: v.categorie_osservate });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Input etichetta="Giorno dello stipendio" type="number" inputMode="numeric" min={1} max={31} value={v.giorno} onChange={(e) => setV({ ...v, giorno: e.target.value })} errore={okGiorno ? undefined : "Da 1 a 31"} />
        <Input etichetta="Pasti fuori a settimana (massimo)" type="number" inputMode="numeric" min={0} max={14} value={v.pasti} onChange={(e) => setV({ ...v, pasti: e.target.value })} errore={okPasti ? undefined : "Da 0 a 14"} />
      </div>
      <div className="grid gap-2">
        <div className="flex items-baseline justify-between">
          <label htmlFor="soglia" className="text-sm font-medium text-testo-2">
            Soglia arancio
          </label>
          <output htmlFor="soglia" className="text-[15px] font-semibold tabular-nums">
            {v.soglia_arancio_pct}%
          </output>
        </div>
        <input id="soglia" type="range" min={0} max={50} step={1} value={v.soglia_arancio_pct} aria-describedby="soglia-nota" onChange={(e) => setV({ ...v, soglia_arancio_pct: Number(e.target.value) })} className="h-11 w-full accent-accento" />
        <p id="soglia-nota" className="text-sm text-testo-3">
          Una barra diventa arancione quando hai speso più del ritmo atteso del mese di oltre questa percentuale. Più è bassa, prima ti avvisa.
        </p>
      </div>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium text-testo-2">Categorie osservate</legend>
        <p className="text-sm text-testo-3">Quelle che vuoi tenere d'occhio nel riepilogo della settimana.</p>
        <div className="flex flex-wrap gap-2">
          {categorie.map((c) => {
            const on = v.categorie_osservate.includes(c);
            return (
              <button key={c} type="button" aria-pressed={on} onClick={() => alterna(c)} className={cx("min-h-11 rounded-xl border px-4 text-[15px] transition-colors", on ? "border-accento bg-accento-tenue font-medium text-accento" : "border-linea text-testo-2 hover:bg-incavo")}>
                {c}
              </button>
            );
          })}
        </div>
      </fieldset>
      <Button type="submit" className="justify-self-start" caricamento={inCorso} disabled={!okGiorno || !okPasti}>
        Salva
      </Button>
    </form>
  );
}

export function Abitudini() {
  const imp = useImpostazioni();
  const cat = useCategorie();
  return (
    <Sezione id="abitudini" titolo="Abitudini e soglie">
      {!imp.data || !cat.data ? <Caricamento errore={imp.isError || cat.isError} /> : <Modulo iniziale={imp.data} categorie={cat.data.filter((c) => c.gruppo !== "entrata").map((c) => c.nome)} />}
    </Sezione>
  );
}
