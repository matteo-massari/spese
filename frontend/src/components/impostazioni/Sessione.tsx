import { LogOut } from "lucide-react";
import { useEsci } from "../Layout";
import { Button } from "../ui/Button";
import { Sezione } from "./Sezione";

export function Sessione() {
  const esci = useEsci();
  return (
    <Sezione id="sessione" titolo="Sessione">
      <p className="text-sm text-testo-2">Esci da questo dispositivo. Dovrai rimettere la password per rientrare.</p>
      <Button variante="secondario" className="justify-self-start" onClick={esci}>
        <LogOut className="size-[18px]" aria-hidden /> Esci
      </Button>
    </Sezione>
  );
}
