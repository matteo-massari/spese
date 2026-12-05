import { euro } from "../../lib/formato";
import type { Mov } from "../../lib/movimenti";

export function RigaMovimento({ m, onApri }: { m: Mov; onApri: (id: number) => void }) {
  const entrata = m.importo_cent > 0;
  return (
    <li>
      <button
        type="button"
        onClick={() => onApri(m.id)}
        className="flex min-h-14 w-full items-center justify-between gap-3 px-5 py-2.5 text-left transition-colors hover:bg-incavo"
      >
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-medium">{m.descrizione}</span>
          <span className="block text-[13px] text-testo-2">{m.categoria ?? "Senza categoria"}</span>
        </span>
        <span className={`shrink-0 text-[15px] font-medium tabular-nums ${entrata ? "text-verde" : ""}`}>
          {entrata ? "+" : ""}
          {euro(m.importo_cent)}
        </span>
      </button>
    </li>
  );
}
