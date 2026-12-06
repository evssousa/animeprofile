// A coleção de figurinhas de quem está logado, lida no navegador (/api/eu/colecao) só quando há o marcador de sessão.
// O HTML das páginas de figurinhas continua igual para todos (cache da CDN). Uma consulta só por visita.
import { useEffect, useSyncExternalStore } from "react";

export type Colecao = { carregada: boolean; logado: boolean; figurinhas: Record<string, number> };

const VAZIA: Colecao = { carregada: false, logado: false, figurinhas: {} };
let estado = VAZIA;
let iniciou = false;
const ouvintes = new Set<() => void>();
const publicar = (e: Colecao) => {
  estado = e;
  ouvintes.forEach((f) => f());
};

function consultar() {
  if (iniciou || typeof document === "undefined") return;
  if (!document.documentElement.dataset.logado) return publicar({ carregada: true, logado: false, figurinhas: {} });
  iniciou = true;
  fetch("/api/eu/colecao", { credentials: "same-origin" })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((j: { logado: boolean; figurinhas: Record<string, number> }) => publicar({ carregada: true, logado: j.logado, figurinhas: j.figurinhas ?? {} }))
    .catch(() => {
      iniciou = false;
      publicar({ carregada: true, logado: false, figurinhas: {} });
    });
}

export function useColecao(): Colecao {
  useEffect(consultar, []);
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    () => estado,
    () => VAZIA,
  );
}
