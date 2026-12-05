import { Pagina } from "../components/Pagina";
import { Abitudini } from "../components/impostazioni/Abitudini";
import { Aspetto } from "../components/impostazioni/Aspetto";
import { Budget } from "../components/impostazioni/Budget";
import { Categorie } from "../components/impostazioni/Categorie";
import { Obiettivo } from "../components/impostazioni/Obiettivo";
import { Regole } from "../components/impostazioni/Regole";
import { Sessione } from "../components/impostazioni/Sessione";
import { Token } from "../components/impostazioni/Token";

const INDICE = [
  ["obiettivo", "Obiettivo"], ["budget", "Budget"], ["categorie", "Categorie"], ["regole", "Regole"],
  ["abitudini", "Abitudini"], ["aspetto", "Aspetto"], ["token", "Token per Claude"], ["sessione", "Sessione"],
];

export function Impostazioni() {
  return (
    <Pagina titolo="Impostazioni">
      <div className="md:grid md:grid-cols-[11rem_1fr] md:items-start md:gap-8">
        <nav aria-label="Sezioni" className="sticky top-6 hidden md:block">
          <ul className="grid gap-1">
            {INDICE.map(([id, t]) => (
              <li key={id}>
                <a href={`#${id}`} className="flex min-h-11 items-center rounded-xl px-3 text-[15px] text-testo-2 hover:bg-incavo hover:text-testo">
                  {t}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="grid gap-4">
          <Obiettivo />
          <Budget />
          <Categorie />
          <Regole />
          <Abitudini />
          <Aspetto />
          <Token />
          <Sessione />
        </div>
      </div>
    </Pagina>
  );
}
