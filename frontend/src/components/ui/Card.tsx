import type { HTMLAttributes } from "react";
import { cx } from "./cx";

// cx non fonde le classi Tailwind: il p-5 di default si applica solo se non ne passi uno tuo (p-0, p-6...).
export function Card({ className, ...p }: HTMLAttributes<HTMLDivElement>) {
  const padding = /(^|\s)p-\d/.test(className ?? "") ? "" : "p-5";
  return <div className={cx("rounded-2xl border border-linea bg-superficie shadow-morbida", padding, className)} {...p} />;
}
