import { CalendarClock } from "lucide-react";
import { euro } from "../../lib/formato";
import { giorniAlloStipendio, type Report } from "../../lib/panoramica";
import { Card } from "../ui/Card";

function Elenco({ titolo, voci, segno }: { titolo: string; voci: [string, number][]; segno: "+" | "" }) {
  if (voci.length === 0) return null;
  return (
    <div>
      <h3 className="text-sm font-medium text-testo-2">{titolo}</h3>
      <ul className="mt-2 grid gap-1.5">
        {voci.map(([nome, cent]) => (
          <li key={nome} className="flex items-baseline justify-between gap-3 text-[15px]">
            <span>{nome}</span>
            <span className={segno ? "font-medium text-verde" : "font-medium"}>{segno}{euro(cent)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const tra = (n: number) => (n === 0 ? "oggi" : n === 1 ? "domani" : `tra ${n} giorni`);

export function EntrateFuori({ report, giornoStipendio }: { report: Report; giornoStipendio: number | null }) {
  const entrate = Object.entries(report.entrate);
  const fuori = Object.entries(report.fuori);
  return (
    <Card className="p-6">
      {giornoStipendio !== null && (
        <div className="mb-5 flex items-center gap-3.5 rounded-xl bg-accento-tenue p-3.5">
          <CalendarClock className="size-5 shrink-0 text-accento" strokeWidth={1.75} aria-hidden />
          <p className="text-[15px]">
            Stipendio <span className="font-semibold">{tra(giorniAlloStipendio(new Date(), giornoStipendio))}</span>
          </p>
        </div>
      )}
      <div className="grid gap-5">
        <Elenco titolo="Entrate del mese" voci={entrate} segno="+" />
        <Elenco titolo="Spese fuori budget" voci={fuori} segno="" />
        {entrate.length === 0 && fuori.length === 0 && <p className="text-[15px] text-testo-2">Nessuna entrata e nessuna spesa fuori budget.</p>}
      </div>
    </Card>
  );
}
