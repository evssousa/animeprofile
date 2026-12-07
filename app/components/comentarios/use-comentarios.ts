// Estado dos comentários no navegador. Começa com a lista do HTML público (igual para todos); para quem está logado (e com o sistema
// aberto) busca a lista fresca e o estado do leitor em /api/comentarios. Curtir, publicar, editar e apagar mudam a tela na hora (otimista)
// e desfazem se a API recusar.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { montarArvore, REGRAS_COMENTARIO } from "~/lib/comentarios-regras";
import type { EstadoLeitor } from "~/server/comentarios/escrita.server";
import type { ComentarioItem, ListaComentarios } from "~/server/comentarios/leitura.server";

export type ItemTela = ComentarioItem & { ago?: string; pendente?: boolean };
export type ListaInicial = { total: number; raizes: (ItemTela & { respostas: ItemTela[] })[] };
export type EuAutor = { nome: string; username: string | null; avatar: string | null; nivel: number | null };

const achatar = (l: ListaInicial | ListaComentarios): ItemTela[] => l.raizes.flatMap(({ respostas, ...raiz }) => [raiz, ...respostas]);

async function chamar(intent: string, campos: Record<string, string>): Promise<{ ok: boolean; erro?: string; [k: string]: unknown }> {
  const f = new FormData();
  f.set("intent", intent);
  for (const [k, v] of Object.entries(campos)) f.set(k, v);
  try {
    const r = await fetch("/api/comentarios", { method: "POST", body: f, credentials: "same-origin" });
    return (await r.json()) as { ok: boolean; erro?: string };
  } catch {
    return { ok: false, erro: "Sem conexão. Tente de novo." };
  }
}

export function useComentarios(postId: string, inicial: ListaInicial, ativo: boolean, eu: EuAutor | null) {
  const [itens, setItens] = useState<ItemTela[]>(() => achatar(inicial));
  const [leitor, setLeitor] = useState<EstadoLeitor | null>(null);
  const [destaque, setDestaque] = useState<string | null>(null);
  const seq = useRef(0);

  useEffect(() => {
    if (!ativo) {
      setLeitor(null);
      return;
    }
    let vivo = true;
    fetch(`/api/comentarios?post=${encodeURIComponent(postId)}`, { credentials: "same-origin" })
      .then((r) => r.json())
      .then((j: { ok: boolean; lista?: ListaComentarios; eu?: EstadoLeitor }) => {
        if (!vivo || !j.ok || !j.lista || !j.eu) return;
        setItens(achatar(j.lista));
        setLeitor(j.eu);
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [ativo, postId]);

  const arvore = useMemo(() => montarArvore(itens), [itens]);
  const total = useMemo(() => arvore.reduce((n, r) => n + (r.estado === "ok" ? 1 : 0) + r.respostas.length, 0), [arvore]);
  const curtidos = useMemo(() => new Set(leitor?.curtidos ?? []), [leitor]);
  const editarAte = useCallback((id: string) => leitor?.meus.find((m) => m.id === id)?.editarAte ?? null, [leitor]);
  const reportados = useMemo(() => new Set(leitor?.reportados ?? []), [leitor]);
  const meu = useCallback((id: string) => !!leitor?.meus.some((m) => m.id === id), [leitor]);

  /** Devolve a mensagem de erro, ou null se publicou. */
  const publicar = useCallback(
    async (texto: string, paiId?: string): Promise<string | null> => {
      const tmp = `tmp-${++seq.current}`;
      setItens((p) => [
        ...p,
        { id: tmp, parentId: paiId ?? null, texto, criadoEm: new Date().toISOString(), editado: false, curtidas: 0, estado: "ok", pendente: true, ago: "agora", autor: eu ? { ...eu, link: eu.username ? `/u/${eu.username}` : null } : null },
      ]);
      const j = await chamar("comentar", { post: postId, texto, ...(paiId ? { pai: paiId } : {}) });
      const item = j.item as ComentarioItem | undefined;
      if (!j.ok || !item) {
        setItens((p) => p.filter((x) => x.id !== tmp));
        return j.erro ?? "Não foi possível publicar agora.";
      }
      setItens((p) => p.map((x) => (x.id === tmp ? { ...item, ago: "agora" } : x)));
      setLeitor((l) => (l ? { ...l, meus: [...l.meus, { id: item.id, editarAte: new Date(Date.parse(item.criadoEm) + REGRAS_COMENTARIO.editarMin * 60_000).toISOString() }] } : l));
      setDestaque(item.id);
      setTimeout(() => setDestaque((d) => (d === item.id ? null : d)), 1400);
      requestAnimationFrame(() => {
        const el = document.getElementById(`c-${item.id}`);
        if (el && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
      });
      return null;
    },
    [postId, eu],
  );

  const curtir = useCallback(
    async (id: string): Promise<string | null> => {
      const ligar = !curtidos.has(id);
      const mexer = (liga: boolean) => {
        setLeitor((l) => (l ? { ...l, curtidos: liga ? [...l.curtidos, id] : l.curtidos.filter((x) => x !== id) } : l));
        setItens((p) => p.map((x) => (x.id === id ? { ...x, curtidas: Math.max(0, x.curtidas + (liga ? 1 : -1)) } : x)));
      };
      mexer(ligar);
      const j = await chamar("curtir", { id, ligar: ligar ? "1" : "0" });
      if (!j.ok) {
        mexer(!ligar);
        return j.erro ?? "Não foi possível agora.";
      }
      setItens((p) => p.map((x) => (x.id === id ? { ...x, curtidas: Number(j.curtidas) } : x)));
      return null;
    },
    [curtidos],
  );

  const editar = useCallback(
    async (id: string, texto: string): Promise<string | null> => {
      const antes = itens.find((x) => x.id === id);
      setItens((p) => p.map((x) => (x.id === id ? { ...x, texto, editado: true } : x)));
      const j = await chamar("editar", { id, texto });
      const item = j.item as ComentarioItem | undefined;
      if (!j.ok || !item) {
        if (antes) setItens((p) => p.map((x) => (x.id === id ? antes : x)));
        return j.erro ?? "Não foi possível salvar agora.";
      }
      setItens((p) => p.map((x) => (x.id === id ? { ...x, texto: item.texto, editado: item.editado } : x)));
      return null;
    },
    [itens],
  );

  const apagar = useCallback(
    async (id: string): Promise<string | null> => {
      const antes = itens.find((x) => x.id === id);
      setItens((p) => p.map((x) => (x.id === id ? { ...x, estado: "apagado", texto: "", autor: null, curtidas: 0 } : x)));
      const j = await chamar("apagar", { id });
      if (!j.ok) {
        if (antes) setItens((p) => p.map((x) => (x.id === id ? antes : x)));
        return j.erro ?? "Não foi possível apagar agora.";
      }
      return null;
    },
    [itens],
  );

  const reportar = useCallback(async (id: string, motivo: string, nota: string): Promise<string | null> => {
    const j = await chamar("reportar", { id, motivo, ...(nota.trim() ? { nota: nota.trim() } : {}) });
    if (!j.ok) return j.erro ?? "Não foi possível enviar agora.";
    setLeitor((l) => (l ? { ...l, reportados: [...l.reportados, id] } : l));
    return null;
  }, []);

  return { arvore, total, leitor, curtidos, reportados, reportar, editarAte, meu, destaque, publicar, curtir, editar, apagar };
}
