import type { Report, Settimana as Sett } from "../../lib/panoramica";
import { euro } from "../../lib/formato";
import { Card } from "../ui/Card";
import { cx } from "../ui/cx";

const giorno = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short" });
const fmt = (iso: string) => giorno.format(new Date(iso + "T00:00:00"));

type Props = { settimana: Sett; report: Report; limitePasti: number; osservate: string[] };

export function Settimana({ settimana, report, limitePasti, osservate }: Props) {
  const pasti = settimana.categorie.find((c) => c.categoria === "Pasti fuori")?.conteggio ?? 0;
  const oltre = pasti > limitePasti;
  return (
    <Card className="p-6">
      <h2 className="text-lg font-semibold tracking-tight">Questa settimana</h2>
      <p className="mt-1 text-sm text-testo-2">Dal {fmt(settimana.da)} al {fmt(settimana.a)}</p>

      <div className="mt-5">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-[15px] font-medium">Pasti fuori</span>
          <span className={cx("text-sm", oltre ? "font-medium text-rosso" : "text-testo-2")}>
            {pasti} di {limitePasti}
          </span>
        </div>
        <div className="mt-2.5 flex gap-1.5" role="img" aria-label={`${pasti} pasti fuori su ${limitePasti} questa settimana`}>
          {Array.from({ length: Math.max(limitePasti, pasti) }, (_, i) => (
            <span key={i} className={cx("h-2 flex-1 rounded-full", i < pasti ? (oltre ? "bg-rosso" : "bg-accento") : "bg-incavo")} />
          ))}
        </div>
        {oltre && <p className="mt-2 text-[13px] text-rosso">Oltre il limite settimanale</p>}
      </div>

      {osservate.length > 0 && (
        <ul className="mt-6 grid gap-2">
          {osservate.map((nome) => {
            const speso = report.righe.find((r) => r.categoria === nome)?.speso_cent ?? 0;
            return (
              <li key={nome} className={cx("flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-[15px]", speso > 0 ? "bg-arancio-tenue text-arancio" : "bg-incavo text-testo-2")}>
                <span className="font-medium">{nome}</span>
                <span>{speso > 0 ? `${euro(speso)} nel mese` : "Nessuna spesa nel mese"}</span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
