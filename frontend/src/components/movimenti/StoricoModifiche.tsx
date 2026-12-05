import { useModifiche } from "../../api/queries";
import { euro } from "../../lib/formato";

const quando = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const mostra = (campo: string, v: string | null) => (v === null ? "vuoto" : campo === "importo_cent" ? euro(Number(v)) : v);
const NOMI: Record<string, string> = { categoria: "Categoria", descrizione: "Descrizione", data: "Data", importo_cent: "Importo", tipo: "Tipo" };

export function StoricoModifiche({ id }: { id: number }) {
  const { data, isPending, isError } = useModifiche(id);
  return (
    <div>
      <h3 className="text-sm font-medium text-testo-2">Storico modifiche</h3>
      {isPending ? (
        <p className="mt-2 text-sm text-testo-3">Caricamento...</p>
      ) : isError ? (
        <p className="mt-2 text-sm text-rosso">Non riesco a caricare lo storico.</p>
      ) : data.length === 0 ? (
        <p className="mt-2 text-sm text-testo-3">Nessuna modifica.</p>
      ) : (
        <ul className="mt-2 grid gap-2">
          {data.map((x, i) => (
            <li key={i} className="text-sm">
              <span className="font-medium">{NOMI[x.campo] ?? x.campo}</span>: {mostra(x.campo, x.prima)} <span aria-label="diventa">→</span> {mostra(x.campo, x.dopo)}
              <span className="block text-[13px] text-testo-3">{quando.format(new Date(x.quando))}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
