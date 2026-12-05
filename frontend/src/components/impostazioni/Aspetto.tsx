import { useState } from "react";
import { useTema, type Tema } from "../../lib/tema";
import { cx } from "../ui/cx";
import { Sezione } from "./Sezione";

// Stesse chiavi di Panoramica: "corrente" (default) o "ultimo" mese visto.
const APERTURA = "spese.meseApertura";

function Scelta<T extends string>({ legenda, valore, opzioni, onCambia }: { legenda: string; valore: T; opzioni: { v: T; testo: string }[]; onCambia: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={legenda} className="grid gap-2">
      <p className="text-sm font-medium text-testo-2">{legenda}</p>
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-incavo p-1">
        {opzioni.map((o) => (
          <button key={o.v} type="button" role="radio" aria-checked={valore === o.v} onClick={() => onCambia(o.v)} className={cx("min-h-11 rounded-lg px-2 text-[15px] font-medium transition-colors", valore === o.v ? "bg-superficie text-testo shadow-morbida" : "text-testo-2 hover:text-testo")}>
            {o.testo}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Aspetto() {
  const [tema, imposta] = useTema();
  const [apertura, setApertura] = useState<"corrente" | "ultimo">(() => (localStorage.getItem(APERTURA) === "ultimo" ? "ultimo" : "corrente"));
  return (
    <Sezione id="aspetto" titolo="Aspetto">
      <Scelta<Tema> legenda="Tema" valore={tema} onCambia={imposta} opzioni={[{ v: "chiaro", testo: "Chiaro" }, { v: "scuro", testo: "Scuro" }, { v: "auto", testo: "Automatico" }]} />
      <div className="grid gap-2">
        <div role="radiogroup" aria-label="Mese all'apertura" className="grid gap-2">
          <p className="text-sm font-medium text-testo-2">Mese all'apertura</p>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-incavo p-1">
            {([["corrente", "Mese corrente"], ["ultimo", "Ultimo visto"]] as const).map(([v, testo]) => (
              <button key={v} type="button" role="radio" aria-checked={apertura === v} onClick={() => (localStorage.setItem(APERTURA, v), setApertura(v))} className={cx("min-h-11 rounded-lg px-2 text-[15px] font-medium transition-colors", apertura === v ? "bg-superficie text-testo shadow-morbida" : "text-testo-2 hover:text-testo")}>
                {testo}
              </button>
            ))}
          </div>
        </div>
        <p className="text-sm text-testo-3">Vale per la Panoramica. Salvato su questo dispositivo.</p>
      </div>
    </Sezione>
  );
}
