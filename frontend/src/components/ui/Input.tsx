import { useId, type InputHTMLAttributes } from "react";
import { cx } from "./cx";

type Props = InputHTMLAttributes<HTMLInputElement> & { etichetta: string; aiuto?: string; errore?: string; etichettaNascosta?: boolean };

/** Campo con etichetta sopra, aiuto ed errore sotto. */
export function Input({ etichetta, etichettaNascosta, aiuto, errore, className, id, ...p }: Props) {
  const auto = useId();
  const i = id ?? auto;
  const nota = errore ?? aiuto;
  return (
    <div className="grid gap-2">
      <label htmlFor={i} className={etichettaNascosta ? "sr-only" : "text-sm font-medium text-testo-2"}>
        {etichetta}
      </label>
      <input
        id={i}
        aria-invalid={!!errore || undefined}
        aria-describedby={nota ? `${i}-nota` : undefined}
        className={cx(
          "h-11 w-full rounded-xl border bg-superficie px-3.5 text-[15px] text-testo placeholder:text-testo-3",
          "transition-colors duration-200 outline-none focus:ring-4",
          errore ? "border-rosso focus:ring-rosso-tenue" : "border-linea focus:border-accento focus:ring-accento-tenue",
          className,
        )}
        {...p}
      />
      {nota && (
        <p id={`${i}-nota`} className={cx("text-sm", errore ? "text-rosso" : "text-testo-3")}>
          {nota}
        </p>
      )}
    </div>
  );
}
