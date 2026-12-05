import { useState } from "react";
import { impostaGruppo, useCategorie } from "../../api/queries";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { Caricamento, Sezione } from "./Sezione";
import { useSalva } from "./useSalva";

const GRUPPI = [
  { valore: "budget", testo: "Con budget" },
  { valore: "fuori_budget", testo: "Fuori budget" },
  { valore: "entrata", testo: "Entrate" },
] as const;
type Gruppo = (typeof GRUPPI)[number]["valore"];

export function Categorie() {
  const q = useCategorie();
  const { salva, inCorso } = useSalva("categorie", impostaGruppo);
  const [nome, setNome] = useState("");
  const [gruppo, setGruppo] = useState<Gruppo>("budget");
  const esiste = (q.data ?? []).some((c) => c.nome.toLowerCase() === nome.trim().toLowerCase());
  return (
    <Sezione id="categorie" titolo="Categorie">
      {!q.data ? (
        <Caricamento errore={q.isError} />
      ) : (
        <>
          {GRUPPI.map((g) => (
            <div key={g.valore}>
              <h3 className="mb-1 text-sm font-medium text-testo-2">{g.testo}</h3>
              <ul className="divide-y divide-linea">
                {q.data.filter((c) => c.gruppo === g.valore).map((c) => (
                  <li key={c.nome} className="flex items-center justify-between gap-3 py-1.5">
                    <span className="text-[15px]">{c.nome}</span>
                    <div className="w-40">
                      <Select etichetta={`Gruppo di ${c.nome}`} etichettaNascosta valore={c.gruppo} opzioni={[...GRUPPI]} onCambia={(v) => salva({ nome: c.nome, gruppo: v as Gruppo })} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <form
            className="grid items-start gap-4 border-t border-linea pt-5 sm:grid-cols-[1fr_11rem_auto]"
            onSubmit={(e) => {
              e.preventDefault();
              if (nome.trim() && !esiste) salva({ nome: nome.trim(), gruppo }, () => setNome(""));
            }}
          >
            <Input etichetta="Nuova categoria" value={nome} onChange={(e) => setNome(e.target.value)} errore={esiste ? "Esiste già" : undefined} />
            <Select etichetta="Gruppo" valore={gruppo} opzioni={[...GRUPPI]} onCambia={(v) => setGruppo(v as Gruppo)} />
            <Button type="submit" className="sm:mt-7" caricamento={inCorso} disabled={!nome.trim() || esiste}>
              Aggiungi
            </Button>
          </form>
        </>
      )}
    </Sezione>
  );
}
