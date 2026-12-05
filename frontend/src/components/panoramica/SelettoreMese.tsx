import { ChevronLeft, ChevronRight } from "lucide-react";
import { meseLabel, mesePrecedente, meseSuccessivo } from "../../lib/formato";
import { Select } from "../ui/Select";
import { Button } from "../ui/Button";

type Props = { mese: string; mesi: string[]; onCambia: (m: string) => void };

/** Frecce + elenco dei mesi con dati. Le frecce si fermano al primo e all'ultimo mese disponibile. */
export function SelettoreMese({ mese, mesi, onCambia }: Props) {
  const elenco = [...new Set([...mesi, mese])].sort().reverse();
  const prec = mesePrecedente(mese);
  const succ = meseSuccessivo(mese);
  return (
    <div className="flex items-center gap-1.5">
      <Button variante="secondario" misura="icona" aria-label="Mese precedente" disabled={!elenco.includes(prec)} onClick={() => onCambia(prec)}>
        <ChevronLeft className="size-5" aria-hidden />
      </Button>
      <div className="w-44 [&_button]:capitalize [&_button]:whitespace-nowrap">
        <Select etichetta="Mese" etichettaNascosta valore={mese} onCambia={onCambia} opzioni={elenco.map((m) => ({ valore: m, testo: meseLabel(m) }))} />
      </div>
      <Button variante="secondario" misura="icona" aria-label="Mese successivo" disabled={!elenco.includes(succ)} onClick={() => onCambia(succ)}>
        <ChevronRight className="size-5" aria-hidden />
      </Button>
    </div>
  );
}
