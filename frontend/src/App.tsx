import { Suspense, lazy } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router";
import { useMe } from "./api/queries";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { Layout } from "./components/Layout";
import { Skeleton } from "./components/ui/Skeleton";
import { Importa } from "./pages/Importa";
import { Login } from "./pages/Login";
import { Movimenti } from "./pages/Movimenti";
import { Panoramica } from "./pages/Panoramica";

// Recharts pesa: Andamento e Impostazioni si caricano a richiesta.
const Andamento = lazy(() => import("./pages/Andamento").then((m) => ({ default: m.Andamento })));
const Impostazioni = lazy(() => import("./pages/Impostazioni").then((m) => ({ default: m.Impostazioni })));

function Caricamento() {
  return (
    <div className="mx-auto grid max-w-5xl gap-4 p-6 md:p-10">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-40" />
    </div>
  );
}

function Protetta() {
  const me = useMe();
  const { pathname, search } = useLocation();
  if (me.isPending)
    return (
      <div className="mx-auto grid max-w-5xl gap-4 p-6 md:p-10">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-40" />
      </div>
    );
  if (me.isError) return <Navigate to={`/login?da=${encodeURIComponent(pathname + search)}`} replace />;
  return <Outlet />;
}

export function App() {
  return (
    <ErrorBoundary>
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Protetta />}>
        <Route element={<Layout />}>
          <Route index element={<Panoramica />} />
          <Route path="movimenti" element={<Movimenti />} />
          <Route path="importa" element={<Importa />} />
          <Route path="andamento" element={<Suspense fallback={<Caricamento />}><Andamento /></Suspense>} />
          <Route path="impostazioni" element={<Suspense fallback={<Caricamento />}><Impostazioni /></Suspense>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Route>
    </Routes>
    </ErrorBoundary>
  );
}
