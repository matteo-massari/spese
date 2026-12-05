import { Input } from "../ui/Input";
import { cx } from "../ui/cx";

export type Segno = "uscita" | "entrata";

/** Uscita/Entrata + importo in euro: il segno non si scrive, si sceglie. */
export function CampoImporto({ segno, onSegno, valore, onValore, errore }: { segno: Segno; onSegno: (s: Segno) => void; valore: string; onValore: (v: string) => void; errore?: string }) {
  return (
    <div className="grid gap-3">
      <div role="group" aria-label="Tipo di movimento" className="grid grid-cols-2 gap-1 rounded-xl bg-incavo p-1">
        {(["uscita", "entrata"] as const).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={segno === s}
            onClick={() => onSegno(s)}
            className={cx(
              "h-11 rounded-lg text-[15px] font-medium capitalize transition-colors",
              segno === s ? "bg-superficie text-testo shadow-morbida" : "text-testo-2 hover:text-testo",
            )}
          >
            {s}
          </button>
        ))}
      </div>
      <Input etichetta="Importo (€)" inputMode="decimal" autoComplete="off" placeholder="12,50" value={valore} onChange={(e) => onValore(e.target.value)} errore={errore} />
    </div>
  );
}
