// Loja de pacotes de quem está logado, lida no navegador (GET /api/eu/pacotes) só com o marcador de sessão: o HTML público
// de /figurinhas continua igual para todos (cache da CDN). `abrir` e `evoluir` falam com o servidor, que decide tudo.
import { useCallback, useEffect, useState } from "react";
import { recarregarViewer } from "~/components/layout/UserMenu";
import { recarregarColecao } from "~/lib/use-colecao";
import type { ofertaPacotes, ResultadoPacote, TipoPacote } from "~/server/stickers/pacotes.server";

export type Oferta = Awaited<ReturnType<typeof ofertaPacotes>>;
export type Resposta<T> = ({ ok: true } & T) | { ok?: false; erro: string; codigo?: string };

export function usePacotes(albumId?: string) {
  const [oferta, setOferta] = useState<Oferta | null>(null);
  const [fase, setFase] = useState<"carregando" | "pronto" | "erro" | "visitante">("visitante");
  const carregar = useCallback(() => {
    if (!document.documentElement.dataset.logado) return setFase("visitante");
    setFase((f) => (f === "pronto" ? f : "carregando"));
    fetch(`/api/eu/pacotes${albumId ? `?album=${albumId}` : ""}`, { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: { logado: boolean } & Oferta) => {
        if (!j.logado) return setFase("visitante");
        setOferta(j);
        setFase("pronto");
      })
      .catch(() => setFase("erro"));
  }, [albumId]);
  useEffect(carregar, [carregar]);
  return { oferta, fase, carregar, setOferta };
}

async function enviar<T>(corpo: unknown): Promise<Resposta<T>> {
  try {
    const r = await fetch("/api/eu/pacotes", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
    const j = (await r.json()) as Resposta<T>;
    if (r.ok) {
      recarregarColecao();
      recarregarViewer();
    }
    return j;
  } catch {
    return { erro: "Sem conexão. Tente de novo." };
  }
}

export type RespostaPacote = Resposta<ResultadoPacote & { oferta: Oferta }>;
export const abrirPacoteApi = (corpo: { tipo: TipoPacote; albumId?: string | null; pedido: string; precoVisto?: { ap?: number } }) => enviar<ResultadoPacote & { oferta: Oferta }>({ acao: "abrir", ...corpo });
export const fixarApi = (stickerId: string, fixar: boolean) => enviar<{ ok: true }>({ acao: "fixar", stickerId, fixar });
export const venderApi = (corpo: { pedido: string; apVisto: number } & ({ itens: { id: string; qtd: number }[] } | { raridades: string[] })) => enviar<{ qtd: number; ap: number; saldo: number }>({ acao: "vender", ...corpo });
export const evoluirApi = (stickerId: string, pedido: string) => enviar<{ estrelas: number; fragmentos: number }>({ acao: "evoluir", stickerId, pedido });
