// Seção de comentários da matéria. O HTML do servidor é igual para todos (a matéria fica em cache): lista estática e, se o sistema
// "Comentários" está aberto a todos, a faixa "Entre para comentar". Para quem está logado, o navegador troca pela lista fresca e mostra o campo
// de comentar, curtir, responder, editar e apagar. Desligado (padrão): "fechados por enquanto" e só leitura; o admin vê a prévia.
import { BotoesConta } from "~/components/conta/BotoesConta";
import { useState } from "react";
import { Link } from "react-router";
import { Info, MessageCircle } from "lucide-react";
import { useSistemas, useViewer } from "~/components/layout/UserMenu";
import { REGRAS_COMENTARIO } from "~/lib/comentarios-regras";
import { useMarcador } from "~/lib/use-marcador";
import type { MotivoNegado } from "~/server/comentarios/escrita.server";
import { BOTAO_PRINCIPAL, Composer } from "./Composer";
import { ItemComentario } from "./ItemComentario";
import { useComentarios, type ItemTela, type ListaInicial } from "./use-comentarios";

export type ListaComAgo = ListaInicial;

const MOTIVO: Record<MotivoNegado, { texto: string; to?: string; botao?: string }> = {
  sem_arroba: { texto: "Escolha seu @ para comentar.", to: "/configuracoes", botao: "Editar perfil" },
  termos: { texto: "Aceite os termos para comentar.", to: "/aceite", botao: "Ver os termos" },
  email: { texto: "Confirme seu e-mail para comentar.", to: "/esqueci-senha", botao: "Confirmar e-mail" },
  exclusao: { texto: "Sua conta está com exclusão marcada." },
  suspenso: { texto: "Sua conta não pode comentar agora." },
};

const MOLDURA = "mt-4 rounded-2xl border border-line bg-surface p-4 shadow-card";

function Faixa({ icone, titulo, texto, acao }: { icone: React.ReactNode; titulo: string; texto?: string; acao?: React.ReactNode }) {
  return (
    <div className={`${MOLDURA} flex min-h-[7.5rem] flex-wrap items-center gap-4`}>
      {icone}
      <div className="min-w-0 flex-1 basis-56">
        <p className="font-bold">{titulo}</p>
        {texto && <p className="text-[0.9rem] text-ink-soft">{texto}</p>}
      </div>
      {acao && <div className="w-full sm:w-auto">{acao}</div>}
    </div>
  );
}

export function Comentarios({ lista, postId, url, pago = false, nome = ["comentário", "comentários"] }: { lista: ListaComAgo; postId: string; url: string; pago?: boolean; /** Como se chama aqui: um e vários (no Feed são respostas). */ nome?: [string, string] }) {
  const sistema = useSistemas()("comentarios");
  const { logado } = useMarcador();
  const v = useViewer();
  const ativo = sistema.visivel && logado;
  const eu = v.fase === "pronto" ? { nome: v.nome, username: v.username ?? null, avatar: v.avatar ?? null, nivel: v.economia?.nivel ?? null } : null;
  const c = useComentarios(postId, lista, ativo, eu);
  const [respondendo, setRespondendo] = useState<{ raiz: string; alvo: string; arroba: string } | null>(null);
  const visiveis = REGRAS_COMENTARIO.visiveis;

  const acoesDe = (item: ItemTela, raizId: string) =>
    ativo && c.leitor?.pode.ok && eu
      ? {
          curtido: c.curtidos.has(item.id),
          meu: c.meu(item.id),
          editarAte: c.editarAte(item.id),
          onCurtir: () => c.curtir(item.id),
          onResponder: () => setRespondendo({ raiz: raizId, alvo: item.id, arroba: item.autor?.username ? `@${item.autor.username} ` : "" }),
          onEditar: (t: string) => c.editar(item.id, t),
          onApagar: () => c.apagar(item.id),
          reportado: c.reportados.has(item.id),
          onReportar: (motivo: string, nota: string) => c.reportar(item.id, motivo, nota),
          eu: { nome: eu.nome, avatar: eu.avatar },
        }
      : undefined;

  // Função (e não componente) de propósito: um componente criado aqui seria recriado a cada render e perderia o texto digitado.
  const conversa = (r: (typeof c.arvore)[number]) => {
    return (
      <li key={r.id} id={`c-${r.id}`} className="scroll-mt-24">
        <ItemComentario c={r} acoes={acoesDe(r, r.id)} destaque={c.destaque === r.id} />
        {(r.respostas.length > 0 || respondendo?.raiz === r.id) && (
          <ul className="mt-4 ml-3 flex flex-col gap-4 border-l-2 border-line pl-3 sm:ml-6 sm:pl-5">
            {r.respostas.map((x) => (
              <li key={x.id} id={`c-${x.id}`} className="scroll-mt-24">
                <ItemComentario c={x} acoes={acoesDe(x, r.id)} destaque={c.destaque === x.id} />
              </li>
            ))}
            {respondendo?.raiz === r.id && eu && (
              <li>
                <Composer
                  nome={eu.nome}
                  avatar={eu.avatar}
                  compacto
                  autoFoco
                  placeholder="Escreva sua resposta…"
                  rotuloBotao="Responder"
                  inicial={respondendo.arroba}
                  onEnviar={(t) => c.publicar(t, respondendo.alvo)}
                  onCancelar={() => setRespondendo(null)}
                />
              </li>
            )}
          </ul>
        )}
      </li>
    );
  };

  let entrada: React.ReactNode;
  if (!sistema.visivel) {
    entrada = (
      <div className={MOLDURA}>
        <p className="text-[0.92rem] text-ink-soft">Os comentários estão fechados por enquanto.{c.total > 0 && " Os comentários abaixo vieram do site anterior."}</p>
      </div>
    );
  } else if (!logado) {
    entrada = (
      <Faixa
        icone={<span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand dark:text-glow"><MessageCircle className="size-5" aria-hidden /></span>}
        titulo="Entre para comentar"
        texto="Use sua conta do Anime Profile para participar da conversa."
        acao={
          <BotoesConta redirect={url} className={`${BOTAO_PRINCIPAL} w-full sm:w-auto`} />
        }
      />
    );
  } else if (!c.leitor || !eu) {
    entrada = (
      <div className={`${MOLDURA} min-h-[7.5rem]`} aria-hidden>
        <div className="h-10 animate-pulse rounded-xl bg-sunken motion-reduce:animate-none" />
      </div>
    );
  } else if (!c.leitor.pode.ok) {
    const m = MOTIVO[c.leitor.pode.motivo];
    entrada = (
      <Faixa
        icone={<span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sunken text-ink-soft"><Info className="size-5" aria-hidden /></span>}
        titulo={m.texto}
        acao={m.to ? <Link to={m.to} className={`${BOTAO_PRINCIPAL} w-full sm:w-auto`}>{m.botao}</Link> : undefined}
      />
    );
  } else {
    entrada = (
      <div className={`${MOLDURA} min-h-[7.5rem]`}>
        <Composer nome={eu.nome} avatar={eu.avatar} onEnviar={(t) => c.publicar(t)} />
      </div>
    );
  }

  return (
    <section id="comentarios" aria-labelledby="comentarios-titulo" className="mt-14 scroll-mt-24">
      <h2 id="comentarios-titulo" className="flex flex-wrap items-center gap-2 font-display text-2xl font-bold">
        <MessageCircle className="size-6 text-brand dark:text-glow" aria-hidden />
        {c.total === 0 ? nome[1][0].toUpperCase() + nome[1].slice(1) : `${c.total} ${nome[c.total === 1 ? 0 : 1]}`}
        {sistema.previa && (
          <span title="Só você vê (Sistemas)" className="rounded-full bg-info-soft px-2 py-0.5 text-[0.7rem] font-bold tracking-[0.06em] text-info uppercase">
            Prévia
          </span>
        )}
      </h2>
      {pago && sistema.visivel && (
        <p className="mt-2 flex items-start gap-2 text-[0.85rem] text-ink-soft">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          Comentários abertos pelo anunciante e moderados pela equipe do Anime Profile.
        </p>
      )}
      {entrada}
      {c.total === 0 && sistema.visivel && <p className="mt-6 text-ink-soft">{nome[0] === "resposta" ? "Ninguém respondeu ainda." : "Ninguém comentou ainda. Seja o primeiro!"}</p>}
      {c.arvore.length > 0 && (
        <>
          <ul className="mt-6 flex flex-col gap-6">{c.arvore.slice(0, visiveis).map(conversa)}</ul>
          {/* os demais ficam recolhidos (sem JavaScript funciona: é um <details>); a página não vira uma lista sem fim no celular */}
          {c.arvore.length > visiveis && (
            <details className="group mt-6">
              <summary className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line bg-surface px-4 text-[0.9rem] font-bold hover:bg-sunken group-open:hidden">
                Ver {nome[0] === "resposta" ? "todas as" : "todos os"} {c.total} {nome[1]}
              </summary>
              <ul className="flex flex-col gap-6">{c.arvore.slice(visiveis).map(conversa)}</ul>
            </details>
          )}
        </>
      )}
    </section>
  );
}
