import { euro } from "../../lib/formato";
import type { Giorno } from "../../lib/movimenti";
import { Card } from "../ui/Card";
import { RigaMovimento } from "./RigaMovimento";

const titoloGiorno = new Intl.DateTimeFormat("it-IT", { weekday: "long", day: "numeric", month: "long" });

export function Lista({ giorni, onApri }: { giorni: Giorno[]; onApri: (id: number) => void }) {
  return (
    <div className="grid gap-4">
      {giorni.map((g) => (
        <section key={g.data} aria-labelledby={`g-${g.data}`}>
          <div className="mb-2 flex items-baseline justify-between gap-3 px-1">
            <h2 id={`g-${g.data}`} className="text-sm font-medium text-testo-2 capitalize">
              {titoloGiorno.format(new Date(g.data + "T00:00:00"))}
            </h2>
            <span className="text-sm text-testo-2 tabular-nums">
              <span className="sr-only">Totale del giorno </span>
              {g.totale_cent > 0 ? "+" : ""}
              {euro(g.totale_cent)}
            </span>
          </div>
          <Card className="overflow-hidden p-0">
            <ul className="divide-y divide-linea">
              {g.movimenti.map((m) => (
                <RigaMovimento key={m.id} m={m} onApri={onApri} />
              ))}
            </ul>
          </Card>
        </section>
      ))}
    </div>
  );
}
