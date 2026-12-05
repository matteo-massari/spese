import * as S from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import { useId } from "react";

type Props = {
  etichetta: string;
  valore?: string;
  onCambia: (v: string) => void;
  opzioni: { valore: string; testo: string }[];
  segnaposto?: string;
  /** Etichetta solo per i lettori di schermo (selettori compatti). */
  etichettaNascosta?: boolean;
};

export function Select({ etichetta, valore, onCambia, opzioni, segnaposto = "Scegli", etichettaNascosta }: Props) {
  const id = useId();
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className={etichettaNascosta ? "sr-only" : "text-sm font-medium text-testo-2"}>
        {etichetta}
      </label>
      <S.Root value={valore} onValueChange={onCambia}>
        <S.Trigger
          id={id}
          className="flex h-11 items-center justify-between gap-2 rounded-xl border border-linea bg-superficie px-3.5 text-left text-[15px] text-testo outline-none transition-colors focus:border-accento focus:ring-4 focus:ring-accento-tenue data-[placeholder]:text-testo-3"
        >
          <S.Value placeholder={segnaposto} />
          <S.Icon>
            <ChevronDown className="size-4 text-testo-3" aria-hidden />
          </S.Icon>
        </S.Trigger>
        <S.Portal>
          <S.Content
            position="popper"
            sideOffset={6}
            className="z-50 max-h-72 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-linea bg-superficie p-1 shadow-alta"
          >
            <S.Viewport>
              {opzioni.map((o) => (
                <S.Item
                  key={o.valore}
                  value={o.valore}
                  className="flex h-10 cursor-default items-center justify-between gap-3 rounded-lg px-3 text-[15px] text-testo outline-none data-[highlighted]:bg-incavo"
                >
                  <S.ItemText>{o.testo}</S.ItemText>
                  <S.ItemIndicator>
                    <Check className="size-4 text-accento" aria-hidden />
                  </S.ItemIndicator>
                </S.Item>
              ))}
            </S.Viewport>
          </S.Content>
        </S.Portal>
      </S.Root>
    </div>
  );
}
