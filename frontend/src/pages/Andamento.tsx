import { useMemo, useState } from "react";
import { ChartLine, WifiOff } from "lucide-react";
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAndamento, useReportCategorie } from "../api/queries";
import { mediaUltimi, mesiSopraObiettivo, pivotCategorie, type RigaCategoria } from "../lib/andamento";
import { euro, meseCorrente, meseLabel } from "../lib/formato";
import type { RigaAndamento } from "../lib/panoramica";
import { Pagina } from "../components/Pagina";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { Select } from "../components/ui/Select";
import { Skeleton } from "../components/ui/Skeleton";
import { cx } from "../components/ui/cx";

const INTERVALLI = [
  { valore: "3", testo: "Ultimi 3 mesi" },
  { valore: "6", testo: "Ultimi 6 mesi" },
  { valore: "12", testo: "Ultimi 12 mesi" },
  { valore: "0", testo: "Tutto" },
];
// Solo token del tema (chiaro e scuro): al giro successivo si schiariscono per distinguere le categorie.
const BASE = ["--accento", "--verde", "--arancio", "--rosso", "--ok", "--testo-3"];
const colore = (i: number) => {
  const v = `var(${BASE[i % BASE.length]})`;
  return i < BASE.length ? v : `color-mix(in oklab, ${v} 55%, var(--superficie))`;
};
const breve = (m: string) => meseLabel(m).split(" ")[0].slice(0, 3);
const asse = { tick: { fill: "var(--testo-3)", fontSize: 12 }, stroke: "var(--linea)", tickLine: false } as const;
const tooltip = {
  contentStyle: { background: "var(--superficie)", border: "1px solid var(--linea)", borderRadius: 12, color: "var(--testo)", fontSize: 14 },
  labelStyle: { color: "var(--testo-2)" },
  cursor: { fill: "var(--incavo)" },
};
const eur = (v: unknown) => euro(Math.round(Number(v) * 100));

function Grafico({ titolo, riepilogo, children }: { titolo: string; riepilogo: string; children: React.ReactNode }) {
  return (
    <Card>
      <h2 className="mb-4 text-lg font-semibold tracking-tight">{titolo}</h2>
      <p className="sr-only">{riepilogo}</p>
      <div className="h-72 w-full min-w-0 md:h-80" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          {children as React.ReactElement}
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

function Dato({ etichetta, valore, colorato }: { etichetta: string; valore: string; colorato?: boolean }) {
  return (
    <div>
      <dt className="text-sm text-testo-2">{etichetta}</dt>
      <dd className={cx("text-lg font-semibold tabular-nums", colorato && "text-verde")}>{valore}</dd>
    </div>
  );
}

export function Andamento() {
  const [intervallo, setIntervallo] = useState("6");
  const [nascoste, setNascoste] = useState<string[]>([]);
  const andamento = useAndamento();
  const tutte = andamento.data as unknown as RigaAndamento[] | undefined;
  const righe = useMemo(() => (tutte && Number(intervallo) ? tutte.slice(-Number(intervallo)) : (tutte ?? [])), [tutte, intervallo]);
  const categorie = useReportCategorie(righe[0]?.mese ?? "", righe.at(-1)?.mese ?? "");
  const pivot = useMemo(() => pivotCategorie((categorie.data ?? []) as unknown as RigaCategoria[]), [categorie.data]);
  const nomi = useMemo(() => [...new Set(pivot.flatMap((r) => Object.keys(r).filter((k) => k !== "mese")))].sort(), [pivot]);

  const selettore = <Select etichetta="Intervallo" etichettaNascosta valore={intervallo} onCambia={setIntervallo} opzioni={INTERVALLI} />;
  const pagina = (corpo: React.ReactNode, azioni?: React.ReactNode) => <Pagina titolo="Andamento" sottotitolo="Entrate, uscite e risparmio mese per mese" azioni={azioni}>{corpo}</Pagina>;
  const conSelettore = (corpo: React.ReactNode) => pagina(corpo, selettore);

  if (andamento.isError || categorie.isError)
    return pagina(
      <Card className="p-0">
        <EmptyState
          icona={WifiOff}
          titolo="Non riesco a caricare l'andamento"
          testo="Controlla la connessione e riprova."
          azione={<Button onClick={() => { if (andamento.isError) andamento.refetch(); if (categorie.isError) categorie.refetch(); }}>Riprova</Button>}
        />
      </Card>,
    );

  if (!tutte)
    return pagina(
      <div className="grid gap-4 lg:gap-5" aria-busy aria-label="Caricamento">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>,
    );

  if (tutte.length === 0)
    return pagina(
      <Card className="p-0">
        <EmptyState icona={ChartLine} titolo="Ancora pochi dati" testo="Dopo il primo mese di movimenti qui vedi entrate, uscite e risparmio nel tempo." />
      </Card>,
    );

  const media = mediaUltimi(tutte, 3, meseCorrente());
  const { k, n } = mesiSopraObiettivo(tutte, meseCorrente());
  const dati = righe.map((r) => ({
    mese: r.mese,
    Entrate: r.entrate_cent / 100,
    Uscite: r.uscite_cent / 100,
    Risparmio: r.risparmio_cent / 100,
    Obiettivo: r.obiettivo_cent ? r.obiettivo_cent / 100 : undefined,
  }));
  const ultima = righe.at(-1)!;
  const riepilogoBarre = `Dal ${meseLabel(righe[0].mese)} al ${meseLabel(ultima.mese)}. Nell'ultimo mese: entrate ${euro(ultima.entrate_cent)}, uscite ${euro(ultima.uscite_cent)}, risparmio ${euro(ultima.risparmio_cent)}.`;
  const totaleCat = nomi.map((c) => ({ c, t: pivot.reduce((s, r) => s + ((r[c] as number) ?? 0), 0) })).sort((a, b) => b.t - a.t);
  const riepilogoCat = `Spesa totale per categoria nel periodo: ${totaleCat.slice(0, 5).map((x) => `${x.c} ${eur(x.t)}`).join(", ") || "nessuna spesa"}.`;
  const alterna = (c: string) => setNascoste((h) => (h.includes(c) ? h.filter((x) => x !== c) : [...h, c]));

  return conSelettore(
    <div className="grid gap-4 lg:gap-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:gap-5">
        <Card>
          <h2 className="text-lg font-semibold tracking-tight">Media ultimi 3 mesi</h2>
          <p className="mb-3 text-sm text-testo-2">Mesi completi, senza quello in corso</p>
          <dl className="flex flex-wrap gap-x-6 gap-y-3">
            <Dato etichetta="Entrate" valore={euro(media.entrate)} />
            <Dato etichetta="Uscite" valore={euro(media.uscite)} />
            <Dato etichetta="Risparmio" valore={euro(media.risparmio)} colorato={media.risparmio > 0} />
          </dl>
        </Card>
        <Card>
          <h2 className="text-lg font-semibold tracking-tight">Obiettivo di risparmio</h2>
          <p className="mb-3 text-sm text-testo-2">Mesi completi, senza quello in corso</p>
          <p className="text-lg font-semibold tabular-nums">Mesi sopra l'obiettivo: {k} su {n}</p>
        </Card>
      </div>

      <Grafico titolo="Entrate, uscite e risparmio" riepilogo={riepilogoBarre}>
        <ComposedChart data={dati} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--linea)" vertical={false} />
          <XAxis dataKey="mese" tickFormatter={breve} {...asse} />
          <YAxis tickFormatter={(v) => `${v}`} width={48} {...asse} axisLine={false} />
          <Tooltip {...tooltip} labelFormatter={(m) => meseLabel(String(m))} formatter={eur} />
          <Bar dataKey="Entrate" fill="var(--verde)" radius={[4, 4, 0, 0]} />
          <Bar dataKey="Uscite" fill="var(--rosso)" radius={[4, 4, 0, 0]} />
          <Line dataKey="Risparmio" stroke="var(--accento)" strokeWidth={2.5} dot={{ r: 3, fill: "var(--accento)" }} />
          <Line dataKey="Obiettivo" stroke="var(--testo-2)" strokeWidth={2} strokeDasharray="6 4" dot={false} />
        </ComposedChart>
      </Grafico>

      <Card>
        <h2 className="mb-4 text-lg font-semibold tracking-tight">Spesa per categoria</h2>
        {!categorie.data ? (
          <Skeleton className="h-72 rounded-xl md:h-80" />
        ) : nomi.length === 0 ? (
          <p className="py-10 text-center text-[15px] text-testo-2">Nessuna spesa nel periodo scelto.</p>
        ) : (
          <>
            <p className="sr-only">{riepilogoCat}</p>
            <div className="h-72 w-full min-w-0 md:h-80" aria-hidden>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={pivot} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="var(--linea)" vertical={false} />
                  <XAxis dataKey="mese" tickFormatter={breve} {...asse} />
                  <YAxis width={48} {...asse} axisLine={false} />
                  <Tooltip {...tooltip} labelFormatter={(m) => meseLabel(String(m))} formatter={eur} itemSorter={(i) => -Number(i.value)} />
                  {nomi.map((c, i) => !nascoste.includes(c) && <Bar key={c} dataKey={c} stackId="s" fill={colore(i)} stroke="var(--superficie)" />)}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-1 gap-y-1">
              {nomi.map((c, i) => (
                <li key={c}>
                  <button
                    type="button"
                    aria-pressed={!nascoste.includes(c)}
                    onClick={() => alterna(c)}
                    className={cx("inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm outline-none focus-visible:ring-4 focus-visible:ring-accento-tenue", nascoste.includes(c) ? "text-testo-3 line-through" : "text-testo")}
                  >
                    <span className="size-3 rounded-sm" style={{ background: nascoste.includes(c) ? "var(--linea)" : colore(i) }} aria-hidden />
                    {c}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </div>,
  );
}
