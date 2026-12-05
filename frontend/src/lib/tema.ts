import { useSyncExternalStore } from "react";

// Tema salvato solo nel browser; la classe `dark` su <html> attiva i token scuri (index.css).
export type Tema = "chiaro" | "scuro" | "auto";
const scuroSistema = matchMedia("(prefers-color-scheme: dark)");
const ascoltatori = new Set<() => void>();

export const leggiTema = (): Tema => (localStorage.getItem("tema") as Tema) || "auto";

export function applicaTema(t: Tema = leggiTema()) {
  const scuro = t === "scuro" || (t === "auto" && scuroSistema.matches);
  document.documentElement.classList.toggle("dark", scuro);
}

export function impostaTema(t: Tema) {
  localStorage.setItem("tema", t);
  applicaTema(t);
  ascoltatori.forEach((f) => f());
}

scuroSistema.addEventListener("change", () => applicaTema());

const iscrivi = (f: () => void) => (ascoltatori.add(f), () => void ascoltatori.delete(f));

export const useTema = () => [useSyncExternalStore(iscrivi, leggiTema), impostaTema] as const;
