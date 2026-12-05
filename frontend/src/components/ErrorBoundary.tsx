import { TriangleAlert } from "lucide-react";
import { Component, type ReactNode } from "react";
import { Button } from "./ui/Button";
import { Card } from "./ui/Card";
import { EmptyState } from "./ui/EmptyState";

/** Chunk lazy non caricato (tipico dopo un deploy con la PWA aperta) o errore di render: invece della pagina bianca, "Ricarica". */
export class ErrorBoundary extends Component<{ children: ReactNode }, { fallito: boolean }> {
  state = { fallito: false };
  static getDerivedStateFromError() {
    return { fallito: true };
  }
  render() {
    if (!this.state.fallito) return this.props.children;
    return (
      <div className="mx-auto max-w-5xl p-6 md:p-10">
        <Card className="p-0">
          <EmptyState
            icona={TriangleAlert}
            titolo="Qualcosa non va"
            testo="Non sono riuscito a caricare questa pagina. Forse l'app è stata aggiornata: ricarica."
            azione={<Button onClick={() => location.reload()}>Ricarica</Button>}
          />
        </Card>
      </div>
    );
  }
}
