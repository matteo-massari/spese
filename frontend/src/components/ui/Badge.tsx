import type { ReactNode } from "react";
import { cx } from "./cx";

export type Stato = "verde" | "arancio" | "rosso" | "ok";
const toni: Record<Stato | "neutro", string> = {
  verde: "bg-verde-tenue text-verde",
  arancio: "bg-arancio-tenue text-arancio",
  rosso: "bg-rosso-tenue text-rosso",
  ok: "bg-ok-tenue text-ok",
  neutro: "bg-incavo text-testo-2",
};

export function Badge({ tono = "neutro", children }: { tono?: Stato | "neutro"; children: ReactNode }) {
  return (
    <span className={cx("inline-flex h-6 items-center rounded-full px-2.5 text-xs font-medium", toni[tono])}>
      {children}
    </span>
  );
}
