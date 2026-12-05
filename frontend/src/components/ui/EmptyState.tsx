import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type Props = { icona: LucideIcon; titolo: string; testo?: string; azione?: ReactNode };

export function EmptyState({ icona: Icona, titolo, testo, azione }: Props) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <div className="mb-5 grid size-14 place-items-center rounded-2xl bg-accento-tenue text-accento">
        <Icona className="size-6" strokeWidth={1.75} aria-hidden />
      </div>
      <h2 className="text-lg font-semibold tracking-tight">{titolo}</h2>
      {testo && <p className="mt-1.5 max-w-[38ch] text-[15px] leading-relaxed text-testo-2">{testo}</p>}
      {azione && <div className="mt-6">{azione}</div>}
    </div>
  );
}
