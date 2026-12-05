import type { Stato } from "./Badge";
import { cx } from "./cx";

const riempi: Record<Stato, string> = { verde: "bg-verde", arancio: "bg-arancio", rosso: "bg-rosso", ok: "bg-ok" };

type Props = {
  valore: number;
  massimo: number;
  stato?: Stato;
  /** Dove "dovresti" essere oggi, 0-1 (ritmo del mese). */
  ritmo?: number;
  etichetta: string;
};

export function ProgressBar({ valore, massimo, stato = "verde", ritmo, etichetta }: Props) {
  const pct = massimo > 0 ? Math.min(100, (valore / massimo) * 100) : valore > 0 ? 100 : 0;
  return (
    <div
      role="progressbar"
      aria-label={etichetta}
      aria-valuemin={0}
      aria-valuemax={massimo}
      aria-valuenow={valore}
      className="relative h-2 rounded-full bg-incavo"
    >
      <div
        className={cx("h-full rounded-full transition-[width] duration-700 ease-morbido", riempi[stato])}
        style={{ width: `${pct}%` }}
      />
      {ritmo !== undefined && (
        <div
          className="absolute -top-1 h-4 w-0.5 rounded-full bg-testo/60"
          style={{ left: `calc(${Math.min(1, Math.max(0, ritmo)) * 100}% - 1px)` }}
          aria-hidden
        />
      )}
    </div>
  );
}
