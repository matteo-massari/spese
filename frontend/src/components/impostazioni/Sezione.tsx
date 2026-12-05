import { ChevronDown } from "lucide-react";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Card } from "../ui/Card";
import { cx } from "../ui/cx";
import { Skeleton } from "../ui/Skeleton";

const md = matchMedia("(min-width: 768px)");
const iscrivi = (f: () => void) => (md.addEventListener("change", f), () => md.removeEventListener("change", f));
export const useDesktop = () => useSyncExternalStore(iscrivi, () => md.matches);

/** Sezione ancorabile: titolo fisso da md in su, accordion sotto. */
export function Sezione({ id, titolo, aperta, children }: { id: string; titolo: string; aperta?: boolean; children: ReactNode }) {
  const desktop = useDesktop();
  const [apertaMobile, setAperta] = useState(() => location.hash === `#${id}` || !!aperta);
  const mostra = desktop || apertaMobile;
  return (
    <section id={id} aria-labelledby={`${id}-t`} className="scroll-mt-6">
      <Card className="p-0">
        <h2 id={`${id}-t`} className="text-lg font-semibold tracking-tight">
          {desktop ? (
            <div className="px-5 pt-5">{titolo}</div>
          ) : (
            <button
              type="button"
              aria-expanded={apertaMobile}
              aria-controls={`${id}-c`}
              onClick={() => setAperta(!apertaMobile)}
              className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl px-5 text-left"
            >
              {titolo}
              <ChevronDown className={cx("size-5 text-testo-3 transition-transform", apertaMobile && "rotate-180")} aria-hidden />
            </button>
          )}
        </h2>
        {mostra && (
          <div id={`${id}-c`} className="grid gap-5 p-5 md:pt-4">
            {children}
          </div>
        )}
      </Card>
    </section>
  );
}

export const Caricamento = ({ errore }: { errore?: boolean }) =>
  errore ? (
    <p className="text-[15px] text-rosso" role="alert">
      Non riesco a caricare questa sezione. Riprova.
    </p>
  ) : (
    <Skeleton className="h-24" />
  );
