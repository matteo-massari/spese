import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { api, dati } from "./client";
import type { components } from "./schema";

type S = components["schemas"];

// Chiavi stabili: le pagine e le invalidazioni usano solo queste.
export const chiavi = {
  me: ["me"],
  report: (mese: string) => ["report", mese],
  movimenti: (mese: string, categoria?: string) => ["movimenti", mese, categoria ?? null],
  modifiche: (id: number) => ["movimenti", "modifiche", id], // sotto "movimenti": ogni modifica la rinfresca
  categorie: ["categorie"],
  budget: (mese: string) => ["budget", mese],
  obiettivi: ["obiettivi"],
  impostazioni: ["impostazioni"],
  regole: ["regole"],
  importazioni: ["importazioni"],
  andamento: ["andamento"],
  reportCategorie: (da: string, a: string) => ["report-categorie", da, a],
  settimana: ["settimana"],
  mesi: ["mesi"],
  token: ["token"],
} as const;

// Cosa tocca ogni modifica: invalidiamo il prefisso, quindi ["report"] copre ogni mese.
const INVALIDA = {
  movimenti: ["movimenti", "report", "mesi", "andamento", "settimana", "report-categorie"],
  categorie: ["categorie", "report", "budget", "movimenti", "andamento", "report-categorie", "settimana"],
  budget: ["budget", "report", "andamento"],
  obiettivi: ["obiettivi", "report", "andamento"],
  impostazioni: ["impostazioni", "report", "settimana"],
  regole: ["regole"],
  importazioni: ["importazioni", "report", "movimenti", "mesi", "andamento", "settimana", "report-categorie"],
  token: ["token"],
} as const;
export type Ambito = keyof typeof INVALIDA;

/** Mutation che, a successo, invalida le query toccate dall'ambito. */
export function useModifica<V, R>(ambito: Ambito, fn: (v: V) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () =>
      Promise.all(INVALIDA[ambito].map((k) => qc.invalidateQueries({ queryKey: [k] as QueryKey }))),
  });
}

export const useMe = () =>
  useQuery({ queryKey: chiavi.me, queryFn: () => dati(api.GET("/api/auth/me")), retry: false });

// tieni: durante il cambio mese mostra i dati del mese prima invece di svuotare la pagina. abilitato: false salta la richiesta.
type Opz = { tieni?: boolean; abilitato?: boolean };
export const useReport = (mese: string, { tieni, abilitato = true }: Opz = {}) =>
  useQuery({
    queryKey: chiavi.report(mese),
    enabled: abilitato,
    placeholderData: tieni ? keepPreviousData : undefined,
    queryFn: () => dati(api.GET("/api/report/mese/{mese}", { params: { path: { mese } } })),
  });

export const useMovimenti = (mese: string, categoria?: string, { tieni }: Opz = {}) =>
  useQuery({
    queryKey: chiavi.movimenti(mese, categoria),
    placeholderData: tieni ? keepPreviousData : undefined,
    queryFn: () => dati(api.GET("/api/movimenti", { params: { query: { mese, categoria } } })),
  });

export const useModifiche = (id: number) =>
  useQuery({
    queryKey: chiavi.modifiche(id),
    queryFn: () => dati(api.GET("/api/movimenti/{id}/modifiche", { params: { path: { id } } })),
  });

export const useCategorie = () =>
  useQuery({ queryKey: chiavi.categorie, queryFn: () => dati(api.GET("/api/categorie")) });

export const useBudget = (mese: string) =>
  useQuery({
    queryKey: chiavi.budget(mese),
    queryFn: () => dati(api.GET("/api/budget", { params: { query: { mese } } })),
  });

export const useObiettivi = () =>
  useQuery({ queryKey: chiavi.obiettivi, queryFn: () => dati(api.GET("/api/obiettivi")) });

export const useImpostazioni = () =>
  useQuery({ queryKey: chiavi.impostazioni, queryFn: () => dati(api.GET("/api/impostazioni")) });

export const useRegole = () =>
  useQuery({ queryKey: chiavi.regole, queryFn: () => dati(api.GET("/api/regole")) });

export const useToken = () =>
  useQuery({ queryKey: chiavi.token, queryFn: () => dati(api.GET("/api/token")) });
export const creaToken = () => dati(api.POST("/api/token"));

export const useImportazioni = () =>
  useQuery({ queryKey: chiavi.importazioni, queryFn: () => dati(api.GET("/api/importazioni")) });

export const useAndamento = () =>
  useQuery({ queryKey: chiavi.andamento, queryFn: () => dati(api.GET("/api/report/andamento")) });

export const useReportCategorie = (da: string, a: string) =>
  useQuery({
    queryKey: chiavi.reportCategorie(da, a),
    enabled: !!da && !!a,
    queryFn: () => dati(api.GET("/api/report/categorie", { params: { query: { da, a } } })),
  });

export const useSettimana = () =>
  useQuery({ queryKey: chiavi.settimana, queryFn: () => dati(api.GET("/api/report/settimana")) });

export const useMesi = () =>
  useQuery({ queryKey: chiavi.mesi, queryFn: () => dati(api.GET("/api/mesi")) });

export const login = (password: string) => dati(api.POST("/api/auth/login", { body: { password } }));
export const logout = () => dati(api.POST("/api/auth/logout"));

export const caricaCsv = (file: File) =>
  dati(
    api.POST("/api/importazioni", {
      body: { file: file as unknown as string }, // il tipo generato dice string, ma è un upload multipart
      bodySerializer: (b) => {
        const f = new FormData();
        f.append("file", b.file as unknown as Blob);
        return f;
      },
    }),
  );

// Impostazioni: hook di lettura e scritture (da passare a useModifica).
export const useStoricoBudget = (categoria: string | null) =>
  useQuery({
    queryKey: ["budget", "storico", categoria],
    enabled: !!categoria,
    queryFn: () => dati(api.GET("/api/budget/{categoria}/storico", { params: { path: { categoria: categoria! } } })),
  });

// Sotto "regole": ogni modifica alle regole rinfresca anche l'anteprima.
export const useAnteprimaRegola = (pattern: string) =>
  useQuery({
    queryKey: ["regole", "anteprima", pattern],
    enabled: !!pattern.trim(),
    queryFn: () => dati(api.GET("/api/regole/anteprima", { params: { query: { pattern } } })),
  });

export const impostaObiettivo = (body: S["ObiettivoIn"]) => dati(api.POST("/api/obiettivi", { body }));
export const impostaBudget = (body: S["BudgetIn"]) => dati(api.POST("/api/budget", { body }));
export const impostaGruppo = (v: { nome: string; gruppo: S["GruppoIn"]["gruppo"] }) =>
  dati(api.PUT("/api/categorie/{nome}", { params: { path: { nome: v.nome } }, body: { gruppo: v.gruppo } }));
export const creaRegola = (body: S["RegolaIn"]) => dati(api.POST("/api/regole", { body }));
export const aggiornaRegola = (v: { id: number; body: S["RegolaIn"] }) =>
  dati(api.PUT("/api/regole/{id}", { params: { path: { id: v.id } }, body: v.body }));
export const eliminaRegola = async (id: number) => {
  await dati(api.DELETE("/api/regole/{id}", { params: { path: { id } } }));
};
export const aggiornaImpostazioni = (body: S["Impostazioni"]) => dati(api.PUT("/api/impostazioni", { body }));
