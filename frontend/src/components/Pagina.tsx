import type { ReactNode } from "react";

/** Intestazione di pagina coerente: titolo, sottotitolo opzionale, azioni a destra. */
export function Pagina({ titolo, sottotitolo, azioni, children }: { titolo: string; sottotitolo?: string; azioni?: ReactNode; children: ReactNode }) {
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-4 md:mb-8">
        <div>
          <h1 className="text-[26px] leading-tight font-semibold tracking-tight md:text-[32px]">{titolo}</h1>
          {sottotitolo && <p className="mt-1 text-[15px] text-testo-2">{sottotitolo}</p>}
        </div>
        {azioni}
      </div>
      {children}
    </>
  );
}

