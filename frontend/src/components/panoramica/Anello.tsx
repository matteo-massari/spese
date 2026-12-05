import { cx } from "../ui/cx";

type Props = { valore: number; massimo: number; etichetta: string; className?: string };

/** Anello di avanzamento: valore/massimo, limitato tra 0 e 100%. */
export function Anello({ valore, massimo, etichetta, className }: Props) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const frazione = massimo > 0 ? Math.min(1, Math.max(0, valore / massimo)) : 0;
  const raggiunto = massimo > 0 && valore >= massimo;
  return (
    <div className={cx("relative grid size-24 shrink-0 place-items-center md:size-[136px]", className)} role="img" aria-label={etichetta}>
      <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" className="stroke-incavo" />
        <circle
          cx="60" cy="60" r={r} fill="none" strokeWidth="10" strokeLinecap="round"
          className={cx("transition-[stroke-dashoffset] duration-1000 ease-morbido", raggiunto ? "stroke-verde" : "stroke-accento")}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - frazione)}
          style={{ opacity: frazione === 0 ? 0 : 1 }}
        />
      </svg>
      <span className="text-xl font-semibold md:text-[26px] tracking-tight">{Math.round(frazione * 100)}%</span>
    </div>
  );
}
