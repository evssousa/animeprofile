// A coleção de figurinhas de quem está logado, lida no navegador (/api/eu/colecao) só quando há o marcador de sessão.
// O HTML das páginas de figurinhas continua igual para todos (cache da CDN). Uma consulta só por visita.
import { useEffect, useSyncExternalStore } from "react";

export type Detalhe = { estrelas: number; fragmentos: number };
export type Recente = { id: string; name: string | null; rarity: "comum" | "raro" | "epico" | "lendario"; thumb: string | null };
export type Venda = Record<"precos" | "livres", Record<Recente["rarity"], number>>;
export type Colecao = { carregada: boolean; logado: boolean; figurinhas: Record<string, number>; detalhes: Record<string, Detalhe>; evolucao: number[]; favoritas: string[]; albuns: Record<string, number>; recentes: Recente[]; poder: number; /** Preço e quantas repetidas livres há em cada raridade; null para visitante. */ venda: Venda | null };

const CUSTOS = [3, 10, 25, 50, 100];
const VAZIA: Colecao = { carregada: false, logado: false, figurinhas: {}, detalhes: {}, evolucao: CUSTOS, favoritas: [], albuns: {}, recentes: [], poder: 0, venda: null };
let estado = VAZIA;
let iniciou = false;
const ouvintes = new Set<() => void>();
const publicar = (e: Colecao) => {
  estado = e;
  ouvintes.forEach((f) => f());
};

function consultar() {
  if (iniciou || typeof document === "undefined") return;
  if (!document.documentElement.dataset.logado) return publicar({ carregada: true, logado: false, figurinhas: {}, detalhes: {}, evolucao: CUSTOS, favoritas: [], albuns: {}, recentes: [], poder: 0, venda: null });
  iniciou = true;
  fetch("/api/eu/colecao", { credentials: "same-origin" })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((j: { logado: boolean; figurinhas: Record<string, number>; detalhes?: Record<string, Detalhe>; evolucao?: number[]; favoritas?: string[]; albuns?: Record<string, number>; recentes?: Recente[]; poder?: number; venda?: Venda | null }) => publicar({ carregada: true, logado: j.logado, figurinhas: j.figurinhas ?? {}, detalhes: j.detalhes ?? {}, evolucao: j.evolucao ?? CUSTOS, favoritas: j.favoritas ?? [], albuns: j.albuns ?? {}, recentes: j.recentes ?? [], poder: j.poder ?? 0, venda: j.venda ?? null }))
    .catch(() => {
      iniciou = false;
      publicar({ carregada: true, logado: false, figurinhas: {}, detalhes: {}, evolucao: CUSTOS, favoritas: [], albuns: {}, recentes: [], poder: 0, venda: null });
    });
}

/** Refaz a consulta (depois de abrir um pacote ou evoluir): os números da tela se atualizam sem recarregar a página. */
export function recarregarColecao() {
  if (typeof document === "undefined" || !document.documentElement.dataset.logado) return;
  iniciou = true;
  fetch("/api/eu/colecao", { credentials: "same-origin" })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((j: { logado: boolean; figurinhas: Record<string, number>; detalhes?: Record<string, Detalhe>; evolucao?: number[]; favoritas?: string[]; albuns?: Record<string, number>; recentes?: Recente[]; poder?: number; venda?: Venda | null }) => publicar({ carregada: true, logado: j.logado, figurinhas: j.figurinhas ?? {}, detalhes: j.detalhes ?? {}, evolucao: j.evolucao ?? CUSTOS, favoritas: j.favoritas ?? [], albuns: j.albuns ?? {}, recentes: j.recentes ?? [], poder: j.poder ?? 0, venda: j.venda ?? null }))
    .catch(() => {});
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
