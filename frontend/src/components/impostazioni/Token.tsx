import { Copy, Download, KeyRound } from "lucide-react";
import { useState } from "react";
import { creaToken, useToken } from "../../api/queries";
import { Button } from "../ui/Button";
import { useToast } from "../ui/Toast";
import { Caricamento, Sezione } from "./Sezione";
import { useSalva } from "./useSalva";

const data = new Intl.DateTimeFormat("it-IT", { dateStyle: "medium", timeStyle: "short" });

function scarica(token: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([token + "\n"], { type: "text/plain" }));
  a.download = "spese-token.txt";
  a.click();
  URL.revokeObjectURL(a.href);
}

/** Token per il chatbot: si vede una volta sola, appena creato; il server tiene solo l'hash. */
export function Token() {
  const stato = useToken();
  const crea = useSalva("token", creaToken);
  const avvisa = useToast();
  const [conferma, setConferma] = useState(false);
  const [nuovo, setNuovo] = useState<string | null>(null);

  const descrizione = !stato.data
    ? null
    : stato.data.creato_il
      ? `Token attuale creato il ${data.format(new Date(stato.data.creato_il))}.`
      : stato.data.da_env
        ? "Token attuale impostato nel file .env del server."
        : "Nessun token: Claude non può caricare movimenti.";

  return (
    <Sezione id="token" titolo="Token per Claude">
      <p className="text-sm text-testo-2">
        Serve a Claude per caricare i movimenti al posto tuo. Creandone uno nuovo, il vecchio smette subito di funzionare.
      </p>
      {stato.isPending || stato.isError ? <Caricamento errore={stato.isError} /> : <p className="text-[15px]">{descrizione}</p>}

      {nuovo ? (
        <div className="grid gap-3 rounded-xl border border-linea bg-incavo p-4">
          <p className="text-sm font-medium" role="status">
            Copialo ora: non verrà più mostrato.
          </p>
          <code className="break-all font-mono text-[15px] select-all">{nuovo}</code>
          <div className="flex flex-wrap gap-2">
            <Button
              variante="secondario"
              misura="sm"
              onClick={() => navigator.clipboard.writeText(nuovo).then(() => avvisa("Copiato"), () => avvisa("Copia non riuscita: selezionalo a mano", "errore"))}
            >
              <Copy className="size-4" aria-hidden /> Copia
            </Button>
            <Button variante="secondario" misura="sm" onClick={() => scarica(nuovo)}>
              <Download className="size-4" aria-hidden /> Scarica
            </Button>
            <Button variante="fantasma" misura="sm" onClick={() => setNuovo(null)}>
              Fatto
            </Button>
          </div>
        </div>
      ) : conferma ? (
        <div className="grid gap-3">
          <p className="text-[15px]" role="alert">
            Il token attuale smetterà di funzionare. Continuare?
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variante="pericolo"
              caricamento={crea.inCorso}
              onClick={() => crea.salva(undefined, (r) => (setNuovo(r.token), setConferma(false)))}
            >
              Crea nuovo token
            </Button>
            <Button variante="fantasma" onClick={() => setConferma(false)}>
              Annulla
            </Button>
          </div>
        </div>
      ) : (
        <Button variante="secondario" className="justify-self-start" onClick={() => setConferma(true)}>
          <KeyRound className="size-[18px]" aria-hidden /> Crea nuovo token
        </Button>
      )}
      {crea.errore && (
        <p role="alert" className="text-sm text-rosso">
          {crea.errore}
        </p>
      )}
    </Sezione>
  );
}
