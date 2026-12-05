import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { chiavi, login } from "../api/queries";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";

// Solo percorsi interni: evita redirect verso altri siti tramite ?da=
const destinazione = (da: string | null) => (da?.startsWith("/") && !da.startsWith("//") ? da : "/");

export function Login() {
  const [password, setPassword] = useState("");
  const [errore, setErrore] = useState<string>();
  const [attesa, setAttesa] = useState(false);
  const [cerca] = useSearchParams();
  const vai = useNavigate();
  const qc = useQueryClient();

  async function entra(e: FormEvent) {
    e.preventDefault();
    setAttesa(true);
    setErrore(undefined);
    try {
      await login(password);
      await qc.invalidateQueries({ queryKey: chiavi.me });
      vai(destinazione(cerca.get("da")), { replace: true });
    } catch (err) {
      setErrore((err as Error).message);
      setAttesa(false);
    }
  }

  return (
    <main className="grid min-h-[100dvh] place-items-center px-5 py-12">
      <div className="w-full max-w-sm">
        <img src="/favicon.svg" alt="" className="size-11" />
        <h1 className="mt-8 text-[28px] leading-tight font-semibold tracking-tight">Bentornato</h1>
        <p className="mt-2 text-[15px] text-testo-2">Entra per vedere come va il mese.</p>
        <form onSubmit={entra} className="mt-8 grid gap-5" noValidate>
          <Input
            etichetta="Password"
            type="password"
            autoComplete="current-password"
            autoFocus
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            errore={errore}
          />
          <Button type="submit" caricamento={attesa} disabled={!password}>
            Entra
          </Button>
        </form>
      </div>
    </main>
  );
}
