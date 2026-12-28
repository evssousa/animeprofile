// O Feed no navegador. Começa com a lista do HTML público (igual para todos); quem está logado recebe a versão dele (sem bloqueados, com as
// próprias curtidas) por /api/feed. Curtir muda a tela na hora e volta atrás se o servidor recusar.
import { useCallback, useEffect, useRef, useState } from "react";
import type { Momento, PerguntaDoDia, Publicacao, Visao } from "~/lib/feed";
import type { Sugestao } from "~/lib/social/sugestoes";
import type { EuNoFeed } from "~/server/feed/feed.server";

export type Comemorar = { itens: Momento[]; dados: string[]; minha: string | null };
export type FeedInicial = { itens: Publicacao[]; mais: boolean; pergunta: PerguntaDoDia | null; momentos: Comemorar };
export type PessoaSugerida = Omit<Sugestao, "id">;
type Resposta = { ok: boolean; erro?: string; item?: Publicacao; itens?: Publicacao[]; mais?: boolean; eu?: EuNoFeed | null; pergunta?: PerguntaDoDia | null; momentos?: Comemorar; sugestoes?: PessoaSugerida[]; curtidas?: number };

const SEM_REDE: Resposta = { ok: false, erro: "Sem conexão. Tente de novo." };
export const lerFeed = (busca: Record<string, string>): Promise<Resposta> =>
  fetch(`/api/feed?${new URLSearchParams(busca)}`, { credentials: "same-origin" }).then((r) => r.json() as Promise<Resposta>).catch(() => SEM_REDE);
export function agirNoFeed(intent: string, campos: Record<string, string | null | undefined>, fotos: Blob[] = []): Promise<Resposta> {
  const f = new FormData();
  f.set("intent", intent);
  for (const [k, v] of Object.entries(campos)) if (v != null) f.set(k, v);
  fotos.forEach((b, i) => f.append("foto", b, `foto-${i}.jpg`));
  return fetch("/api/feed", { method: "POST", body: f, credentials: "same-origin" }).then((r) => r.json() as Promise<Resposta>).catch(() => SEM_REDE);
}

/** Junta o estado do leitor de duas respostas (página nova ou publicação nova). */
const juntar = (a: EuNoFeed | null, b: EuNoFeed | null | undefined): EuNoFeed | null =>
  !b ? a : !a ? b : { ...b, curtidas: [...new Set([...a.curtidas, ...b.curtidas])], meus: [...a.meus.filter((m) => !b.meus.some((n) => n.id === m.id)), ...b.meus], reportadas: [...new Set([...a.reportadas, ...b.reportadas])] };

export type AcoesPublicacao = {
  eu: EuNoFeed | null;
  curtir: (id: string) => Promise<string | null>;
  abrir: (id: string) => Promise<string | null>;
  editar: (id: string, texto: string, spoiler: boolean) => Promise<string | null>;
  apagar: (id: string) => Promise<string | null>;
  denunciar: (id: string, motivo: string, nota: string) => Promise<string | null>;
  bloquear: (username: string) => Promise<string | null>;
};

export function useFeed(inicial: FeedInicial, filtro: { visao: Visao; anime: number | null }, logado: boolean, /** Outra origem para os dados de quem está logado (a página de uma publicação). Fica a da primeira vez. */ origem?: () => Promise<Resposta>) {
  const daOrigem = useRef(origem);
  const [itens, setItens] = useState(inicial.itens);
  const [mais, setMais] = useState(inicial.mais);
  const [pergunta, setPergunta] = useState(inicial.pergunta);
  const [comemorar, setComemorar] = useState(inicial.momentos);
  const [sugestoes, setSugestoes] = useState<PessoaSugerida[]>([]);
  const [eu, setEu] = useState<EuNoFeed | null>(null);
  const [fase, setFase] = useState<"pronto" | "carregando" | "erro">("pronto");
  const [tentativa, setTentativa] = useState(0);
  const euAgora = useRef(eu);
  euAgora.current = eu;
  const { visao, anime } = filtro;
  const busca = useCallback((extra: Record<string, string> = {}) => ({ ...(visao !== "tudo" ? { ver: visao } : {}), ...(anime ? { anime: String(anime) } : {}), ...extra }), [visao, anime]);

  // Trocou de filtro (ou voltou para a página): recomeça do que veio no HTML.
  useEffect(() => {
    setItens(inicial.itens);
    setMais(inicial.mais);
    setPergunta(inicial.pergunta);
    setComemorar(inicial.momentos);
  }, [inicial]);

  useEffect(() => {
    if (!logado) return setEu(null);
    let vivo = true;
    setFase("carregando");
    (daOrigem.current ? daOrigem.current() : lerFeed(busca())).then((j) => {
      if (!vivo) return;
      if (!j.ok || !j.itens) return setFase("erro");
      setItens(j.itens);
      setMais(Boolean(j.mais));
      setEu(j.eu ?? null);
      if (j.pergunta !== undefined) setPergunta(j.pergunta);
      if (j.momentos) setComemorar(j.momentos);
      setSugestoes(j.sugestoes ?? []);
      setFase("pronto");
    });
    return () => {
      vivo = false;
    };
  }, [logado, busca, inicial, tentativa]);

  const trocar = useCallback((id: string, fn: (p: Publicacao) => Publicacao) => setItens((l) => l.map((p) => (p.id === id ? fn(p) : p))), []);

  const verMais = useCallback(async () => {
    const ultimo = itens.at(-1);
    if (!ultimo) return;
    setFase("carregando");
    const j = await lerFeed(busca({ antes: ultimo.id }));
    if (!j.ok || !j.itens) return setFase("erro");
    setItens((l) => [...l, ...j.itens!.filter((n) => !l.some((p) => p.id === n.id))]);
    setMais(Boolean(j.mais));
    setEu((e) => juntar(e, j.eu));
    setFase("pronto");
  }, [itens, busca]);

  const publicar = useCallback(async (campos: Record<string, string | null | undefined>, fotos: Blob[] = []): Promise<string | null> => {
    const j = await agirNoFeed("publicar", campos, fotos);
    if (!j.ok || !j.item) return j.erro ?? "Não deu para publicar agora.";
    const item = j.item;
    setItens((l) => [item, ...l]);
    setEu((e) => juntar(e, j.eu));
    if (campos.pergunta) setPergunta((p) => (p ? { ...p, respostas: p.respostas + 1, rostos: [{ nome: item.autor.nome, avatar: item.autor.avatar }, ...p.rostos].slice(0, 3) } : p));
    return null;
  }, []);

  const parabens = useCallback(async (chave: string): Promise<string | null> => {
    setComemorar((c) => ({ ...c, dados: [...c.dados, chave] }));
    const j = await agirNoFeed("parabens", { chave });
    if (j.ok) return null;
    setComemorar((c) => ({ ...c, dados: c.dados.filter((x) => x !== chave) }));
    return j.erro ?? "Não deu agora.";
  }, []);

  const acoes: Omit<AcoesPublicacao, "eu"> = {
    async curtir(id) {
      const ligar = !euAgora.current?.curtidas.includes(id);
      const mexer = (liga: boolean) => {
        setEu((e) => (e ? { ...e, curtidas: liga ? [...e.curtidas, id] : e.curtidas.filter((x) => x !== id) } : e));
        trocar(id, (p) => ({ ...p, curtidas: Math.max(0, p.curtidas + (liga ? 1 : -1)) }));
      };
      mexer(ligar);
      const j = await agirNoFeed("curtir", { id, ligar: ligar ? "1" : "0" });
      if (!j.ok) return mexer(!ligar), j.erro ?? "Não deu agora.";
      trocar(id, (p) => ({ ...p, curtidas: Number(j.curtidas) }));
      return null;
    },
    async abrir(id) {
      const j = await lerFeed({ abrir: id });
      if (!j.ok || !j.item) return j.erro ?? "Não deu agora.";
      trocar(id, () => j.item!);
      return null;
    },
    async editar(id, texto, spoiler) {
      const j = await agirNoFeed("editar", { id, texto, spoiler: spoiler ? "1" : "0" });
      if (!j.ok || !j.item) return j.erro ?? "Não deu para salvar agora.";
      trocar(id, () => j.item!);
      return null;
    },
    async apagar(id) {
      const j = await agirNoFeed("apagar", { id });
      if (!j.ok) return j.erro ?? "Não deu para apagar agora.";
      setItens((l) => l.filter((p) => p.id !== id));
      setTentativa((t) => t + 1); // a pergunta de hoje pode voltar a aceitar resposta
      return null;
    },
    async denunciar(id, motivo, nota) {
      const j = await agirNoFeed("denunciar", { id, motivo, nota: nota.trim() || null });
      if (!j.ok) return j.erro ?? "Não deu para enviar agora.";
      setEu((e) => (e ? { ...e, reportadas: [...e.reportadas, id] } : e));
      return null;
    },
    async bloquear(username) {
      const f = new FormData();
      f.set("intent", "bloquear");
      f.set("para", username);
      const j = await fetch("/api/eu/seguir", { method: "POST", body: f, credentials: "same-origin" }).then((r) => r.json() as Promise<Resposta>).catch(() => SEM_REDE);
      if (!j.ok) return j.erro ?? "Não deu para bloquear agora.";
      setItens((l) => l.filter((p) => p.autor.username !== username));
      setTentativa((t) => t + 1);
      return null;
    },
  };

  return { itens, mais, pergunta, comemorar, sugestoes, eu, fase, verMais, publicar, parabens, acoes: { ...acoes, eu } satisfies AcoesPublicacao, denovo: () => setTentativa((t) => t + 1) };
}
