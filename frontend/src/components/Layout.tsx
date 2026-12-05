import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeftRight, ChartLine, LayoutGrid, LogOut, Monitor, Moon, Plus, Settings2, Sun, Upload, type LucideIcon,
} from "lucide-react";
import { Link, NavLink, Outlet, useNavigate } from "react-router";
import { logout } from "../api/queries";
import { useTema, type Tema } from "../lib/tema";
import { cx } from "./ui/cx";

const voci: { a: string; testo: string; icona: LucideIcon }[] = [
  { a: "/", testo: "Panoramica", icona: LayoutGrid },
  { a: "/movimenti", testo: "Movimenti", icona: ArrowLeftRight },
  { a: "/importa", testo: "Importa", icona: Upload },
  { a: "/andamento", testo: "Andamento", icona: ChartLine },
  { a: "/impostazioni", testo: "Impostazioni", icona: Settings2 },
];

// L'aggiunta manuale vive nella pagina Movimenti; qui basta aprirla.
const NUOVO = "/movimenti?nuovo=1";

const prossimo: Record<Tema, Tema> = { auto: "chiaro", chiaro: "scuro", scuro: "auto" };
const temaInfo: Record<Tema, { icona: LucideIcon; testo: string }> = {
  auto: { icona: Monitor, testo: "Tema automatico" },
  chiaro: { icona: Sun, testo: "Tema chiaro" },
  scuro: { icona: Moon, testo: "Tema scuro" },
};

function Marchio() {
  return (
    <Link to="/" className="flex items-center gap-2.5 rounded-xl">
      <img src="/favicon.svg" alt="" className="size-8" />
      <span className="text-[17px] font-semibold tracking-tight">Spese</span>
    </Link>
  );
}

export function useEsci() {
  const qc = useQueryClient();
  const vai = useNavigate();
  return async () => {
    await logout().catch(() => {}); // anche se fallisce, lato client la sessione finisce
    qc.clear();
    vai("/login", { replace: true });
  };
}

function BottoneTema({ conTesto }: { conTesto?: boolean }) {
  const [tema, imposta] = useTema();
  const { icona: Icona, testo } = temaInfo[tema];
  return (
    <button
      onClick={() => imposta(prossimo[tema])}
      className={cx(
        "flex h-11 items-center gap-3 rounded-xl text-testo-2 transition-colors hover:bg-incavo hover:text-testo",
        conTesto ? "px-3" : "w-11 justify-center",
      )}
      aria-label={`${testo}. Cambia tema`}
      title={testo}
    >
      <Icona className="size-[18px]" aria-hidden />
      {conTesto && <span className="text-[15px]">{testo}</span>}
    </button>
  );
}

export function Layout() {
  const esci = useEsci();
  return (
    <div className="min-h-[100dvh] md:grid md:grid-cols-[216px_1fr] lg:grid-cols-[248px_1fr]">
      {/* Computer: barra laterale */}
      <aside className="sticky top-0 hidden h-[100dvh] flex-col border-r border-linea bg-superficie/60 px-3 py-6 md:flex lg:px-4">
        <div className="px-2">
          <Marchio />
        </div>
        <Link
          to={NUOVO}
          className="mt-8 flex h-11 items-center justify-center gap-2 rounded-xl bg-accento text-[15px] font-medium text-su-accento shadow-morbida transition duration-200 ease-morbido hover:brightness-110 active:scale-[0.98]"
        >
          <Plus className="size-[18px]" aria-hidden /> Nuovo movimento
        </Link>
        <nav className="mt-6 grid gap-1" aria-label="Principale">
          {voci.map(({ a, testo, icona: Icona }) => (
            <NavLink
              key={a}
              to={a}
              end={a === "/"}
              className={({ isActive }) =>
                cx(
                  "flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] transition-colors",
                  isActive ? "bg-incavo font-medium text-testo" : "text-testo-2 hover:bg-incavo/60 hover:text-testo",
                )
              }
            >
              <Icona className="size-[18px]" aria-hidden />
              {testo}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto grid gap-1 border-t border-linea pt-4">
          <BottoneTema conTesto />
          <button
            onClick={esci}
            className="flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] text-testo-2 transition-colors hover:bg-incavo hover:text-testo"
          >
            <LogOut className="size-[18px]" aria-hidden /> Esci
          </button>
        </div>
      </aside>

      {/* Telefono: barra in alto */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-linea bg-fondo/85 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-xl md:hidden">
        <Marchio />
        <div className="-mr-2 flex items-center">
          <BottoneTema />
          <button
            onClick={esci}
            className="grid size-11 place-items-center rounded-xl text-testo-2 hover:bg-incavo hover:text-testo"
            aria-label="Esci"
          >
            <LogOut className="size-[18px]" aria-hidden />
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 pt-6 pb-[calc(9.5rem+env(safe-area-inset-bottom))] sm:px-6 md:px-8 md:pt-10 md:pb-16 lg:px-10">
        <Outlet />
      </main>

      {/* Telefono: pulsante flottante e navigazione in basso */}
      <Link
        to={NUOVO}
        aria-label="Nuovo movimento"
        className="fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 grid size-14 place-items-center rounded-2xl bg-accento text-su-accento shadow-alta transition duration-200 ease-morbido active:scale-95 md:hidden"
      >
        <Plus className="size-6" aria-hidden />
      </Link>
      <nav
        aria-label="Principale"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-linea bg-superficie/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
      >
        {voci.map(({ a, testo, icona: Icona }) => (
          <NavLink
            key={a}
            to={a}
            end={a === "/"}
            className={({ isActive }) =>
              cx(
                "flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                isActive ? "text-accento" : "text-testo-3 hover:text-testo",
              )
            }
          >
            <Icona className="size-[22px]" strokeWidth={1.75} aria-hidden />
            {testo}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
