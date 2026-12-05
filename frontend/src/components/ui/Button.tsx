import type { ButtonHTMLAttributes } from "react";
import { cx } from "./cx";

const varianti = {
  primario: "bg-accento text-su-accento hover:brightness-110 shadow-morbida",
  secondario: "bg-superficie text-testo border border-linea hover:bg-incavo",
  fantasma: "text-testo-2 hover:bg-incavo hover:text-testo",
  pericolo: "bg-rosso text-su-rosso hover:brightness-110",
};
const misure = { md: "h-11 px-4 gap-2 text-[15px]", sm: "h-9 px-3 gap-1.5 text-sm", icona: "size-11" };

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: keyof typeof varianti;
  misura?: keyof typeof misure;
  caricamento?: boolean;
};

export function Button({ variante = "primario", misura = "md", caricamento, className, disabled, children, ...p }: Props) {
  return (
    <button
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-xl font-medium whitespace-nowrap select-none",
        "transition duration-200 ease-morbido active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
        varianti[variante],
        misure[misura],
        className,
      )}
      disabled={disabled || caricamento}
      aria-busy={caricamento || undefined}
      {...p}
    >
      {caricamento && <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />}
      {children}
    </button>
  );
}
