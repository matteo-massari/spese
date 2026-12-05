import { useState, type ReactNode } from "react";
import { LayoutGrid, WifiOff } from "lucide-react";
import { Link } from "react-router";
import { useAndamento, useImpostazioni, useMesi, useMovimenti, useReport, useSettimana } from "../api/queries";
import { meseCorrente, mesePrecedente, meseLabel } from "../lib/formato";
import { stipendioAtteso, type Report, type RigaAndamento, type Settimana as Sett } from "../lib/panoramica";
import { Pagina } from "../components/Pagina";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { Skeleton } from "../components/ui/Skeleton";
import { BarreCategorie } from "../components/panoramica/BarreCategorie";
import { EntrateFuori } from "../components/panoramica/EntrateFuori";
import { Riepilogo } from "../components/panoramica/Riepilogo";
import { SelettoreMese } from "../components/panoramica/SelettoreMese";
import { Settimana } from "../components/panoramica/Settimana";
import { UltimiMovimenti } from "../components/panoramica/UltimiMovimenti";

// Il mese di apertura e' quello corrente, salvo l'opzione "ultimo" (Impostazioni): l'ultimo mese visto ha una chiave a parte.
const APERTURA = "spese.meseApertura";
const ULTIMO = "spese.ultimoMese";
const iniziale = () => {
  const m = localStorage.getItem(ULTIMO);
  return localStorage.getItem(APERTURA) === "ultimo" && m && /^\d{4}-\d{2}$/.test(m) ? m : meseCorrente();
};
const sali = (i: number) => ({ animation: "sali 0.55s var(--ease-morbido) both", animationDelay: `${i * 70}ms` });

export function Panoramica() {
  const [mese, setMese] = useState(iniziale);
  const scegli = (m: string) => {
    localStorage.setItem(ULTIMO, m);
    setMese(m);
  };
  const corrente = mese === meseCorrente();

  const mesi = useMesi();
  const report = useReport(mese, { tieni: true });
  const precedente = useReport(mesePrecedente(mese), { abilitato: corrente });
  const precedente2 = useReport(mesePrecedente(mesePrecedente(mese)), { abilitato: corrente });
  const andamento = useAndamento();
  const imp = useImpostazioni();
  const settimana = useSettimana();
  const movimenti = useMovimenti(mese, undefined, { tieni: true });

  const r = report.data as unknown as Report | undefined;
  const riga = (andamento.data as unknown as RigaAndamento[] | undefined)?.find((x) => x.mese === mese);
  const obiettivo = riga?.obiettivo_cent ? riga.obiettivo_cent : null;

  const selettore = <SelettoreMese mese={mese} mesi={mesi.data ?? []} onCambia={scegli} />;
  // Un solo <Pagina>: l'intestazione e il selettore restano montati (e col focus) mentre il corpo cambia.
  const pagina = (corpo: ReactNode) => (
    <Pagina titolo="Panoramica" sottotitolo={meseLabel(mese)} azioni={selettore}>
      {corpo}
    </Pagina>
  );

  if (report.isError || imp.isError)
    return pagina(
      <Card className="p-0">
        <EmptyState
          icona={WifiOff}
          titolo="Non riesco a caricare il mese"
          testo="Controlla la connessione e riprova."
          azione={
            <Button
              onClick={() => {
                if (report.isError) report.refetch();
                if (imp.isError) imp.refetch();
              }}
            >
              Riprova
            </Button>
          }
        />
      </Card>,
    );

  if (!r || !imp.data)
    return pagina(
      <div className="grid gap-4 lg:gap-5" aria-busy aria-label="Caricamento">
        <Skeleton className="h-64 rounded-2xl md:h-56" />
        <div className="grid gap-4 lg:grid-cols-[7fr_5fr] lg:gap-5">
          <Skeleton className="h-96 rounded-2xl" />
          <div className="grid content-start gap-4 lg:gap-5">
            <Skeleton className="h-52 rounded-2xl" />
            <Skeleton className="h-44 rounded-2xl" />
          </div>
        </div>
      </div>,
    );

  if (r.righe.length === 0)
    return pagina(
      <Card className="p-0">
        <EmptyState
          icona={LayoutGrid}
          titolo="Nessun dato per questo mese"
          testo="Quando registri o importi dei movimenti, qui trovi quanto ti resta e come vanno i budget."
          azione={
            <Link to="/movimenti?nuovo=1" className="inline-flex h-11 items-center rounded-xl bg-accento px-4 text-[15px] font-medium text-su-accento shadow-morbida transition duration-200 ease-morbido hover:brightness-110 active:scale-[0.98]">
              Aggiungi un movimento
            </Link>
          }
        />
      </Card>,
    );

  const ritmo = corrente ? r.giorni_passati / r.giorni : null;
  const sett = settimana.data as unknown as Sett | undefined;
  // La previsione serve lo stipendio atteso (minimo degli ultimi 2 mesi) solo se quello corrente non e' ancora arrivato.
  const atteso =
    "Stipendio" in r.entrate ? 0 : precedente.isLoading || precedente2.isLoading ? null : stipendioAtteso([precedente.data, precedente2.data] as unknown as Report[]);

  return pagina(
    <div className={`grid grid-cols-1 gap-4 transition-opacity duration-200 lg:gap-5 ${report.isPlaceholderData ? "opacity-60" : ""}`} aria-busy={report.isPlaceholderData}>
      <div style={sali(0)}>
        <Riepilogo report={r} obiettivoCent={obiettivo} correntePct={ritmo} sogliaArancio={imp.data.soglia_arancio_pct} stipendioAtteso={atteso} />
      </div>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[7fr_5fr] lg:gap-5">
        <div style={sali(1)}>
          <BarreCategorie report={r} ritmo={ritmo} />
        </div>
        <div className="grid grid-cols-1 gap-4 lg:gap-5">
          {corrente && sett && (
            <div style={sali(2)}>
              <Settimana settimana={sett} report={r} limitePasti={imp.data.limite_pasti_fuori_settimana} osservate={imp.data.categorie_osservate} />
            </div>
          )}
          <div style={sali(3)}>
            <EntrateFuori report={r} giornoStipendio={corrente ? imp.data.giorno_stipendio : null} />
          </div>
          <div style={sali(4)}>
            <UltimiMovimenti movimenti={movimenti.data ?? []} />
          </div>
        </div>
      </div>
    </div>,
  );
}
