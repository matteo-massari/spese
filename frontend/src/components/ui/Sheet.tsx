import * as D from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";

type Props = {
  aperto: boolean;
  onCambia: (aperto: boolean) => void;
  titolo: string;
  descrizione?: string;
  children: ReactNode;
};

/** Pannello dal basso su telefono, finestra centrata da md in su. */
export function Sheet({ aperto, onCambia, titolo, descrizione, children }: Props) {
  return (
    <D.Root open={aperto} onOpenChange={onCambia}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-40 bg-testo/30 backdrop-blur-[2px] data-[state=open]:animate-[dissolvi_200ms]" />
        <D.Content
          className="fixed inset-x-0 bottom-0 z-50 max-h-[90dvh] overflow-y-auto rounded-t-3xl border border-linea bg-superficie p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-alta outline-none data-[state=open]:animate-[sali_280ms_var(--ease-morbido)] md:inset-x-auto md:top-1/2 md:bottom-auto md:left-1/2 md:w-full md:max-w-md md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-3xl md:pb-6 md:data-[state=open]:animate-[dissolvi_200ms]"
        >
          <div className="mx-auto -mt-2 mb-4 h-1 w-10 rounded-full bg-linea md:hidden" aria-hidden />
          <div className="mb-5 flex items-start justify-between gap-4">
            <div className="grid gap-1">
              <D.Title className="text-lg font-semibold tracking-tight">{titolo}</D.Title>
              {descrizione ? (
                <D.Description className="text-sm text-testo-2">{descrizione}</D.Description>
              ) : (
                <D.Description className="sr-only">{titolo}</D.Description>
              )}
            </div>
            <D.Close className="-m-2 grid size-11 place-items-center rounded-xl text-testo-3 hover:bg-incavo hover:text-testo" aria-label="Chiudi">
              <X className="size-5" />
            </D.Close>
          </div>
          {children}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
