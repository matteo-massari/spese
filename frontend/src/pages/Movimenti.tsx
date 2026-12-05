import { useEffect, useState } from "react";
import { ArrowLeftRight, Plus, Search, WifiOff } from "lucide-react";
import { useSearchParams } from "react-router";
import { useMesi, useMovimenti } from "../api/queries";
import { meseCorrente, meseLabel } from "../lib/formato";
import { filtraTesto, raggruppaPerGiorno } from "../lib/movimenti";
import { Pagina } from "../components/Pagina";
import { SelettoreMese } from "../components/panoramica/SelettoreMese";
import { DettaglioMovimento } from "../components/movimenti/DettaglioMovimento";
import { Lista } from "../components/movimenti/Lista";
import { NuovoMovimento } from "../components/movimenti/NuovoMovimento";
import { SceltaCategoria, VUOTA } from "../components/movimenti/SceltaCategoria";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { Input } from "../components/ui/Input";
import { Skeleton } from "../components/ui/Skeleton";

export function Movimenti() {
  const [params, setParams] = useSearchParams();
  const mese = params.get("mese") ?? meseCorrente();
  const categoria = params.get("categoria") ?? undefined;
  const q = params.get("q") ?? "";
  const [aperto, setAperto] = useState<number>();
  const [nuovo, setNuovo] = useState(false);

  // Filtri nella query string, senza riempire la cronologia a ogni lettera.
  const imposta = (chiave: string, valore?: string) =>
    setParams((p) => {
      if (valore) p.set(chiave, valore);
      else p.delete(chiave);
      return p;
    }, { replace: true });

  // Il "+" della Layout arriva con ?nuovo=1: apri il form e togli il parametro.
  useEffect(() => {
    if (params.get("nuovo")) {
      setNuovo(true);
      imposta("nuovo");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- imposta cambia a ogni render, conta solo il parametro
  }, [params.get("nuovo")]);

  const mesi = useMesi();
  const lista = useMovimenti(mese, categoria, { tieni: true });
  const tutti = lista.data;
  const visibili = tutti && filtraTesto(tutti, q);
  const selezionato = tutti?.find((m) => m.id === aperto);

  const aggiungi = (
    <Button onClick={() => setNuovo(true)}>
      <Plus className="size-5" aria-hidden /> Nuovo
    </Button>
  );

  let corpo;
  if (lista.isError)
    corpo = (
      <Card className="p-0">
        <EmptyState icona={WifiOff} titolo="Non riesco a caricare i movimenti" testo="Controlla la connessione e riprova." azione={<Button onClick={() => lista.refetch()}>Riprova</Button>} />
      </Card>
    );
  else if (!visibili)
    corpo = (
      <div className="grid gap-3" aria-busy aria-label="Caricamento">
        <Skeleton className="h-16 rounded-2xl" />
        <Skeleton className="h-16 rounded-2xl" />
        <Skeleton className="h-16 rounded-2xl" />
      </div>
    );
  else if (tutti.length === 0)
    corpo = (
      <Card className="p-0">
        <EmptyState
          icona={ArrowLeftRight}
          titolo={categoria ? "Nessun movimento in questa categoria" : "Nessun movimento in questo mese"}
          testo={categoria ? "Prova un'altra categoria o un altro mese." : "Aggiungi una spesa o un'entrata, oppure importa il file della banca."}
          azione={aggiungi}
        />
      </Card>
    );
  else if (visibili.length === 0)
    corpo = (
      <Card className="p-0">
        <EmptyState icona={Search} titolo="Nessun risultato" testo={`Nessun movimento corrisponde a "${q}".`} />
      </Card>
    );
  else
    corpo = (
      <div className={`transition-opacity duration-200 ${lista.isPlaceholderData ? "opacity-60" : ""}`} aria-busy={lista.isPlaceholderData}>
        <Lista giorni={raggruppaPerGiorno(visibili)} onApri={setAperto} />
      </div>
    );

  return (
    <Pagina titolo="Movimenti" sottotitolo={meseLabel(mese)} azioni={aggiungi}>
      <div className="mb-5 grid gap-3 md:grid-cols-[auto_1fr_14rem] md:items-end">
        <SelettoreMese mese={mese} mesi={mesi.data ?? []} onCambia={(m) => imposta("mese", m)} />
        <Input etichetta="Cerca" type="search" placeholder="Cerca nella descrizione" autoComplete="off" value={q} onChange={(e) => imposta("q", e.target.value)} />
        <SceltaCategoria etichetta="Categoria" vuota="Tutte le categorie" valore={categoria ?? VUOTA} onCambia={(c) => imposta("categoria", c === VUOTA ? undefined : c)} />
      </div>
      {corpo}
      {selezionato && <DettaglioMovimento key={selezionato.id} m={selezionato} onChiudi={() => setAperto(undefined)} />}
      {nuovo && <NuovoMovimento onChiudi={() => setNuovo(false)} onCreato={(d) => imposta("mese", d.slice(0, 7))} />}
    </Pagina>
  );
}
