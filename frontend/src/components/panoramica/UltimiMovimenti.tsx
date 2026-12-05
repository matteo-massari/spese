import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import { euro } from "../../lib/formato";
import type { components } from "../../api/schema";
import { Card } from "../ui/Card";

type Mov = components["schemas"]["MovimentoOut"];
const giorno = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short" });

export function UltimiMovimenti({ movimenti }: { movimenti: Mov[] }) {
  const ultimi = [...movimenti].sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id).slice(0, 5);
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight">Ultimi movimenti</h2>
        <Link to="/movimenti" className="-my-1 inline-flex h-11 items-center gap-1 rounded-lg px-2.5 text-sm font-medium text-accento hover:bg-accento-tenue">
          Vedi tutti <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
      {ultimi.length === 0 ? (
        <p className="mt-4 text-[15px] text-testo-2">Nessun movimento in questo mese.</p>
      ) : (
        <ul className="mt-3 grid gap-1">
          {ultimi.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-[15px] font-medium">{m.descrizione}</p>
                <p className="text-[13px] text-testo-2">
                  {giorno.format(new Date(m.data + "T00:00:00"))}, {m.categoria ?? "Senza categoria"}
                </p>
              </div>
              <span className={`shrink-0 text-[15px] font-medium ${m.importo_cent > 0 ? "text-verde" : ""}`}>
                {m.importo_cent > 0 ? "+" : ""}
                {euro(m.importo_cent)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
