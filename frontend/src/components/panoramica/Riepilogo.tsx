import { Link } from "react-router";
import { euro } from "../../lib/formato";
import { saldoPrevisto, type Report } from "../../lib/panoramica";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { ProgressBar } from "../ui/ProgressBar";
import type { Stato } from "../ui/Badge";
import { Anello } from "./Anello";

type Props = { report: Report; obiettivoCent: number | null; correntePct: number | null; sogliaArancio: number; stipendioAtteso: number | null };

export function Riepilogo({ report, obiettivoCent, correntePct, sogliaArancio, stipendioAtteso }: Props) {
  const resta = report.totale_budget_cent - report.totale_speso_cent;
  const oltre = resta < 0;
  const usato = report.totale_budget_cent > 0 ? (report.totale_speso_cent / report.totale_budget_cent) * 100 : 0;
  const stato: Stato = oltre ? "rosso" : 100 - usato < sogliaArancio ? "arancio" : "verde";
  const corrente = correntePct !== null;
  const previsto = corrente && stipendioAtteso !== null ? saldoPrevisto(report, stipendioAtteso) : null;
  const saldo = report.saldo_cent;

  return (
    <Card className="grid gap-0 p-0 lg:grid-cols-[1.1fr_1fr]">
      <section className="p-6 md:p-8" aria-label="Budget del mese">
        <p className="text-[15px] font-medium text-testo-2">{oltre ? "Sei oltre di" : "Ti restano"}</p>
        <p className={`mt-1 text-5xl font-semibold tracking-tight ${oltre ? "text-rosso" : ""}`}>{euro(Math.abs(resta))}</p>
        <div className="mt-6">
          <ProgressBar valore={report.totale_speso_cent} massimo={report.totale_budget_cent} stato={stato} ritmo={correntePct ?? undefined} etichetta="Budget speso nel mese" />
        </div>
        <p className="mt-3 text-sm text-testo-2">
          Spesi {euro(report.totale_speso_cent)} su {euro(report.totale_budget_cent)} di budget
        </p>
      </section>

      <section className="flex items-center gap-4 border-t border-linea p-6 md:gap-6 lg:border-t-0 lg:border-l md:p-8" aria-label="Risparmio del mese">
        {obiettivoCent !== null && (
          <Anello valore={saldo} massimo={obiettivoCent} etichetta={`Risparmio verso l'obiettivo di ${euro(obiettivoCent)}`} />
        )}
        <div className="min-w-0">
          <p className="text-[15px] font-medium text-testo-2">Risparmio del mese</p>
          <p className={`mt-1 text-2xl font-semibold tracking-tight md:text-3xl ${saldo < 0 ? "text-rosso" : ""}`}>{euro(saldo)}</p>
          {obiettivoCent === null ? (
            <Link to="/impostazioni" className="-ml-2 mt-0.5 inline-flex h-11 items-center rounded-lg px-2 text-sm font-medium text-accento underline-offset-4 hover:underline">
              Imposta un obiettivo
            </Link>
          ) : (
            <div className="mt-2 grid gap-1.5 text-sm text-testo-2">
              <p>Obiettivo {euro(obiettivoCent)}</p>
              {corrente && previsto === null ? (
                <p className="text-testo-3">Previsione in calcolo</p>
              ) : previsto !== null ? (
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>Previsione {euro(previsto)}</span>
                  <Badge tono={previsto >= obiettivoCent ? "verde" : "arancio"}>{previsto >= obiettivoCent ? "In linea" : "Sotto obiettivo"}</Badge>
                </p>
              ) : (
                <p>
                  <Badge tono={saldo >= obiettivoCent ? "verde" : "arancio"}>
                    {saldo >= obiettivoCent ? "Obiettivo raggiunto" : `Mancavano ${euro(obiettivoCent - saldo)}`}
                  </Badge>
                </p>
              )}
              {previsto !== null && <p className="text-[13px] text-testo-3">
                  {"Stipendio" in report.entrate
                    ? "Assume che spenderai tutto il budget."
                    : `Assume uno stipendio di ${euro(stipendioAtteso ?? 0)} (il più basso degli ultimi 2 mesi) e che spenderai tutto il budget.`}
                </p>}
            </div>
          )}
        </div>
      </section>
    </Card>
  );
}
