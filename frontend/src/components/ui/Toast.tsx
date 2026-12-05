import * as T from "@radix-ui/react-toast";
import { CircleAlert, CircleCheck } from "lucide-react";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

type Avviso = { id: number; testo: string; tono: "ok" | "errore" };
const Ctx = createContext<(testo: string, tono?: Avviso["tono"]) => void>(() => {});

/** `const avvisa = useToast(); avvisa("Salvato")` oppure `avvisa(msg, "errore")`. */
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [avvisi, setAvvisi] = useState<Avviso[]>([]);
  const avvisa = useCallback(
    (testo: string, tono: Avviso["tono"] = "ok") => setAvvisi((a) => [...a, { id: Date.now() + Math.random(), testo, tono }]),
    [],
  );
  return (
    <Ctx.Provider value={avvisa}>
      <T.Provider swipeDirection="down" duration={4000}>
        {children}
        {avvisi.map((a) => (
          <T.Root
            key={a.id}
            onOpenChange={(o) => !o && setAvvisi((l) => l.filter((x) => x.id !== a.id))}
            className="flex items-center gap-3 rounded-2xl border border-linea bg-superficie px-4 py-3 shadow-alta data-[state=open]:animate-[sali_280ms_var(--ease-morbido)] data-[swipe=end]:translate-y-[var(--radix-toast-swipe-end-y)]"
          >
            {a.tono === "ok" ? (
              <CircleCheck className="size-5 shrink-0 text-verde" aria-hidden />
            ) : (
              <CircleAlert className="size-5 shrink-0 text-rosso" aria-hidden />
            )}
            <T.Description className="text-[15px]">{a.testo}</T.Description>
          </T.Root>
        ))}
        <T.Viewport className="fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex flex-col gap-2 outline-none md:inset-x-auto md:right-6 md:bottom-6 md:w-96" />
      </T.Provider>
    </Ctx.Provider>
  );
}
