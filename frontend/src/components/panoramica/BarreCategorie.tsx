import { euro } from "../../lib/formato";
import type { Report } from "../../lib/panoramica";
import { Card } from "../ui/Card";
import { ProgressBar } from "../ui/ProgressBar";

const testoStato = { verde: "text-testo-3", arancio: "text-arancio", rosso: "text-rosso", ok: "text-ok" } as const;

/** Una barra per categoria con budget; in cima le più vicine al limite. Con `ritmo` mostra dove dovresti essere oggi. */
export function BarreCategorie({ report, ritmo }: { report: Report; ritmo: number | null }) {
  const righe = [...report.righe].sort((a, b) => b.pct - a.pct);
  return (
    <Card className="p-6 md:p-7">
      <h2 className="text-lg font-semibold tracking-tight">Budget per categoria</h2>
      {ritmo !== null && <p className="mt-1 text-sm text-testo-2">La lineetta indica dove dovresti essere a oggi.</p>}
      <ul className="mt-6 grid gap-6">
        {righe.map((r) => (
          <li key={r.categoria}>
            <div className="mb-2.5 flex items-baseline justify-between gap-3">
              <span className="truncate text-[15px] font-medium">{r.categoria}</span>
              <span className="shrink-0 text-sm text-testo-2">
                <span className="font-medium text-testo">{euro(r.speso_cent)}</span> / {euro(r.budget_cent)}
              </span>
            </div>
            <ProgressBar valore={r.speso_cent} massimo={r.budget_cent} stato={r.stato} ritmo={ritmo !== null && ritmo < 1 ? ritmo : undefined} etichetta={`${r.categoria}: speso ${euro(r.speso_cent)} su ${euro(r.budget_cent)}`} />
            <p className={`mt-2 text-[13px] ${testoStato[r.stato]}`}>
              {r.resta_cent < 0 ? `Oltre di ${euro(-r.resta_cent)}` : r.stato === "ok" ? "Budget usato" : `Restano ${euro(r.resta_cent)}`}
            </p>
          </li>
        ))}
      </ul>
    </Card>
  );
}
