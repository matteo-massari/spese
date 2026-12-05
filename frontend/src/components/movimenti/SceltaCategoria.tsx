import { useCategorie } from "../../api/queries";
import { Select } from "../ui/Select";

/** Elenco delle categorie dal backend. `vuota` aggiunge una voce iniziale (es. "Tutte"), con valore sentinella `VUOTA`. */
export const VUOTA = "_";

export function SceltaCategoria({ etichetta, valore, onCambia, vuota, etichettaNascosta }: { etichetta: string; valore?: string; onCambia: (c: string) => void; vuota?: string; etichettaNascosta?: boolean }) {
  const { data = [] } = useCategorie();
  const opzioni = [...(vuota ? [{ valore: VUOTA, testo: vuota }] : []), ...data.map((c) => ({ valore: c.nome, testo: c.nome }))];
  return <Select etichetta={etichetta} etichettaNascosta={etichettaNascosta} valore={valore} onCambia={onCambia} opzioni={opzioni} />;
}
