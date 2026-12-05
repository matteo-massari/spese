import { FileText, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Link } from "react-router";
import { api, dati } from "../api/client";
import { caricaCsv, useImportazioni, useModifica } from "../api/queries";
import { Pagina } from "../components/Pagina";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { Skeleton } from "../components/ui/Skeleton";
import { useToast } from "../components/ui/Toast";
import { cx } from "../components/ui/cx";
import { conAvviso } from "../lib/conAvviso";
import { euro } from "../lib/formato";

type Esito = Awaited<ReturnType<typeof caricaCsv>>;
type Saltata = Esito["saltati"][number];
const dataIt = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");
const quando = (iso: string) => new Date(iso).toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short" });

// L'esito non dice quali mesi sono entrati: leggiamo le date dal file stesso (prima colonna, GG/MM/AAAA).
const meseRecente = (testo: string) =>
  testo.match(/^\s*\d{2}\/(\d{2})\/(\d{4});/gm)
    ?.map((r) => r.trim().replace(/^\d{2}\/(\d{2})\/(\d{4});/, "$2-$1"))
    .sort()
    .at(-1);

export function Importa() {
  const input = useRef<HTMLInputElement>(null);
  const [sopra, setSopra] = useState(false);
  const [esito, setEsito] = useState<Esito>();
  const [mese, setMese] = useState<string>();
  const [errore, setErrore] = useState<string>();
  const registro = useImportazioni();
  const carica = useModifica("importazioni", caricaCsv);
  const avvisa = useToast();
  // Senza categoria nell'esito decidono le regole esercenti.
  const forza = useModifica(
    "movimenti",
    conAvviso(
      avvisa,
      ({ riga }: { riga: Saltata; i: number }) =>
        dati(api.POST("/api/movimenti", { body: { movimenti: [{ ...riga, categoria: riga.categoria || undefined }], forza: true } })),
      ({ riga }) => `Aggiunto: ${riga.descrizione}`,
    ),
  );
  const aggiungi = (riga: Saltata, i: number) =>
    forza.mutate({ riga, i }, { onSuccess: () => setEsito((e) => e && { ...e, saltati: e.saltati.filter((_, k) => k !== i) }) });

  function scegli(f?: File) {
    if (!f) return;
    setEsito(undefined);
    setErrore(undefined);
    if (input.current) input.current.value = ""; // permette di ricaricare lo stesso file
    if (!f.name.toLowerCase().endsWith(".csv")) return setErrore("Scegli un file con estensione .csv.");
    f.text().then((t) => setMese(meseRecente(t)));
    carica.mutate(f, {
      onSuccess: setEsito,
      onError: (e) => setErrore(e.message),
    });
  }

  return (
    <Pagina titolo="Importa" sottotitolo="Carica il file CSV della banca: i movimenti già presenti vengono saltati.">
      <Card
        className={cx("mb-6 border-dashed text-center", sopra && "border-accento bg-accento-tenue")}
        onDragOver={(e) => { e.preventDefault(); setSopra(true); }}
        onDragLeave={() => setSopra(false)}
        onDrop={(e) => { e.preventDefault(); setSopra(false); scegli(e.dataTransfer.files[0]); }}
      >
        <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-accento-tenue text-accento">
          <Upload className="size-6" strokeWidth={1.75} aria-hidden />
        </div>
        <p className="mb-4 text-[15px] text-testo-2">Trascina qui il file .csv oppure sceglilo dal dispositivo.</p>
        <input ref={input} id="file-csv" type="file" accept=".csv,text/csv" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => scegli(e.target.files?.[0])} />
        <Button caricamento={carica.isPending} onClick={() => input.current?.click()}>
          {carica.isPending ? "Caricamento…" : "Scegli file CSV"}
        </Button>
      </Card>

      <div aria-live="polite">
        {errore && (
          <Card className="mb-6 border-rosso text-rosso" role="alert">
            {errore}
          </Card>
        )}
        {esito && (
          <Card className="mb-6">
            <h2 className="text-lg font-semibold">
              {esito.nuove === 1 ? "1 movimento aggiunto" : `${esito.nuove} movimenti aggiunti`}
            </h2>
            {esito.saltati.length > 0 && (
              <>
                <p className="mt-3 text-[15px] text-testo-2">
                  {esito.saltati.length === 1 ? "1 doppione saltato:" : `${esito.saltati.length} doppioni saltati:`}
                </p>
                <ul className="mt-2 divide-y divide-linea text-[15px]">
                  {esito.saltati.map((r, i) => (
                    <li key={i} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
                      <span>{dataIt(r.data)} · {r.descrizione}</span>
                      <span className="flex items-center gap-3">
                        <span className="tabular-nums">{euro(r.importo_cent)}</span>
                        <Button
                          variante="secondario"
                          misura="sm"
                          caricamento={forza.isPending && forza.variables?.i === i}
                          disabled={forza.isPending}
                          aria-label={`Aggiungi comunque: ${r.descrizione}`}
                          onClick={() => aggiungi(r, i)}
                        >
                          Aggiungi comunque
                        </Button>
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {esito.nuove > 0 && (
              <Link
                to={mese ? `/movimenti?mese=${mese}` : "/movimenti"}
                className="mt-4 inline-flex min-h-11 items-center font-medium text-accento underline"
              >
                Vai ai movimenti
              </Link>
            )}
          </Card>
        )}
      </div>

      <Card className="mb-6">
        <h2 className="mb-2 text-lg font-semibold">Formato atteso</h2>
        <p className="text-[15px] text-testo-2">Separatore punto e virgola, data GG/MM/AAAA, importo con la virgola (uscite negative).</p>
        <code className="mt-3 block overflow-x-auto rounded-lg bg-incavo p-3 text-sm whitespace-nowrap">Data;Descrizione;Tipo;Importo (EUR);Categoria</code>
      </Card>

      <h2 className="mb-3 text-lg font-semibold">Import recenti</h2>
      <Card className="p-0">
        {registro.isPending ? (
          <Skeleton className="m-5 h-16" />
        ) : registro.isError ? (
          <p className="p-5 text-rosso">{registro.error.message}</p>
        ) : registro.data.length === 0 ? (
          <EmptyState icona={FileText} titolo="Nessun import ancora" testo="Dopo il primo caricamento lo trovi qui." />
        ) : (
          <ul className="divide-y divide-linea">
            {registro.data.slice(0, 20).map((i) => (
              <li key={i.id} className="flex flex-wrap justify-between gap-x-4 px-5 py-3 text-[15px]">
                <span>
                  {quando(i.quando)} · {i.file ?? "senza nome"} <span className="text-testo-2">({i.fonte})</span>
                </span>
                <span className="text-testo-2">{i.nuove} nuove · {i.saltate} saltate</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </Pagina>
  );
}
