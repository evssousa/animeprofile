// Salvos (/salvos): a fila de leitura. O que a pessoa guardou fica em "Para ler" até ela ler (ou marcar); depois vai para "Já li".
// Só para quem está logado. Ao lado, matérias em alta que ainda não estão guardadas.
import { useState } from "react";
import { data, Link, redirect, useFetcher } from "react-router";
import { ArrowDownWideNarrow, ArrowUpWideNarrow, Bookmark, BookmarkCheck, BookmarkX, Check, Search, Undo2, X } from "lucide-react";
import type { Route } from "./+types/salvos";
import { BOTAO_MARCA } from "~/components/base";
import { BOTAO_BRANCO } from "~/components/home/SeuDia";
import { Capa, SOMBRA } from "~/components/news/Pecas";
import { PageHeader } from "~/components/PageHeader";
import { mini } from "~/lib/images";
import { readingLabel, timeAgo } from "~/lib/format";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import { filtrarSalvos, resumoDaFila, ROTULO_SALVO, type ListaSalvos, type OrdemSalvos, type SalvoNaTela, type TipoSalvo } from "~/lib/salvos";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { mostReadSince, type PostCard } from "~/server/content/posts.server";
import { sameOrigin } from "~/server/http.server";
import { alternarMateria, devolverSalvo, listarSalvos, marcarLida, removerSalvo } from "~/server/perfil/salvos.server";
import { portaoSistema, sistemaAbertoPara } from "~/server/sistemas/sistemas.server";

const SUGESTOES = 4;
/** Lista curta não precisa de busca. */
const COM_BUSCA = 8;

export const meta = () => [{ title: "Salvos | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }];

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "salvos");
  const u = await obterUsuarioLogado(request);
  if (!u) throw redirect("/login?redirect=/salvos");
  // Blog fechado: os posts dele dariam 404. Ficam guardados e voltam a aparecer quando o Blog abrir.
  const blog = await sistemaAbertoPara(request, "blog");
  const agora = new Date();
  const [salvos, alta] = await Promise.all([listarSalvos(u.userId, { blog }), mostReadSince(30, 40).catch(() => [])]);
  const guardadas = new Set(salvos.map((s) => s.id));
  return {
    itens: salvos.map((i): SalvoNaTela => ({ ...i, ha: timeAgo(i.quando, agora) })),
    sugestoes: alta.filter((p) => !guardadas.has(p.id) && !p.patrocinador).slice(0, SUGESTOES),
  };
}

export async function action({ request }: Route.ActionArgs) {
  await portaoSistema(request, "salvos");
  const u = await obterUsuarioLogado(request);
  if (!u) throw redirect("/login?redirect=/salvos");
  if (!sameOrigin(request)) throw data("Origem inválida", { status: 403 });
  const f = await request.formData();
  const campo = (n: string) => String(f.get(n) ?? "");
  const [acao, tipo, id] = [campo("acao"), campo("tipo"), campo("id")];
  if (acao === "devolver") await devolverSalvo(u.userId, tipo, id, campo("quando"), campo("lida") === "1");
  else if (acao === "lida" || acao === "fila") await marcarLida(u.userId, tipo, id, acao === "lida");
  else if (acao === "guardar") await alternarMateria(u.userId, id, true);
  else if (acao === "remover") await removerSalvo(u.userId, tipo, id);
  else throw data("Ação inválida", { status: 400 });
  return { ok: true };
}

type Acao = "remover" | "devolver" | "lida" | "fila";
const DESFAZ: Record<Exclude<Acao, "devolver">, Acao> = { remover: "devolver", lida: "fila", fila: "lida" };
const RECADO: Record<Exclude<Acao, "devolver">, string> = { remover: "Tirada dos salvos.", lida: "Foi para “Já li”.", fila: "Voltou para a fila." };
const pilula = (on: boolean) => `inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 text-[0.95rem] font-semibold whitespace-nowrap ${on ? "bg-gradient-brand" : "bg-sunken hover:text-link"}`;
const detalhe = (i: SalvoNaTela) => [i.tipo === "blog" && i.autor ? `Blog de @${i.autor}` : ROTULO_SALVO[i.tipo], i.minutos && readingLabel(i.minutos)].filter(Boolean).join(", ");

export default function Salvos({ loaderData }: Route.ComponentProps) {
  const { itens, sugestoes } = loaderData;
  const [lista, setLista] = useState<ListaSalvos>("fila");
  const [tipo, setTipo] = useState<TipoSalvo | null>(null);
  const [busca, setBusca] = useState("");
  const [ordem, setOrdem] = useState<OrdemSalvos>("recentes");
  const [feito, setFeito] = useState<{ i: SalvoNaTela; acao: Exclude<Acao, "devolver"> } | null>(null);
  const envio = useFetcher();

  const tipos = (["noticia", "artigo", "blog"] as const).filter((t) => itens.some((i) => i.tipo === t));
  const n = { fila: itens.filter((i) => !i.lidaEm).length, lidas: itens.filter((i) => i.lidaEm).length };
  // Enquanto o servidor responde, o que mudou já sai da lista.
  const saindo = envio.formData && envio.formData.get("acao") !== "devolver" ? envio.formData.get("id") : null;
  const visiveis = filtrarSalvos(itens, { lista, tipo, busca, ordem }).filter((i) => i.id !== saindo);
  const [proxima, ...resto] = lista === "fila" && !busca.trim() ? visiveis : [undefined, ...visiveis];

  function enviar(acao: Acao, i: SalvoNaTela) {
    envio.submit({ acao, tipo: i.tipo, id: i.id, quando: i.quando, lida: i.lidaEm ? "1" : "0" }, { method: "post" });
    setFeito(acao === "devolver" ? null : { i, acao });
  }
  const desfazer = () => {
    if (!feito) return;
    enviar(DESFAZ[feito.acao], feito.i);
    setFeito(null);
  };

  return (
    <div>
      <PageHeader label="Salvos" title="Guardado para" destaque="ler depois" intro={resumoDaFila(itens)} />
      <div className={PAGINA_SEM_TOPO}>
        {itens.length === 0 ? (
          <Vazia sugestoes={sugestoes} />
        ) : (
          <div className="grid grid-cols-1 gap-9 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start xl:grid-cols-[minmax(0,1fr)_350px]">
            <div className="min-w-0">
              <div role="group" aria-label="Filtrar" className="relative -mx-4 flex items-center gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden">
                {([["fila", "Para ler", Bookmark], ["lidas", "Já li", Check]] as const).map(([k, rotulo, Icone]) => (
                  <button key={k} type="button" aria-pressed={lista === k} onClick={() => setLista(k)} className={pilula(lista === k)}>
                    <Icone className="size-[17px]" aria-hidden /> {rotulo}
                    <span className={`min-w-5 rounded-full px-1.5 text-center text-xs leading-5 font-bold tabular-nums ${lista === k ? "bg-white text-[#a32a21]" : "bg-surface text-ink-soft"}`}>{n[k]}</span>
                  </button>
                ))}
                {tipos.length > 1 && (
                  <>
                    <span className="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden />
                    {tipos.map((t) => (
                      <button key={t} type="button" aria-pressed={tipo === t} onClick={() => setTipo(tipo === t ? null : t)} className={pilula(tipo === t)}>
                        {{ noticia: "Notícias", artigo: "Artigos", blog: "Blog" }[t]}
                        {tipo === t && <X className="size-4" aria-hidden />}
                      </button>
                    ))}
                  </>
                )}
              </div>

              {itens.length > COM_BUSCA && (
                <div className="mt-3 flex gap-2">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
                    <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar nos salvos" aria-label="Buscar nos salvos" className="h-11 w-full rounded-full bg-sunken pr-11 pl-11 text-[1rem] focus:ring-2 focus:ring-link/40 focus:outline-none" />
                    {busca && (
                      <button type="button" onClick={() => setBusca("")} aria-label="Limpar busca" className="absolute top-0 right-0 grid size-11 place-items-center text-ink-soft hover:text-ink">
                        <X className="size-4" aria-hidden />
                      </button>
                    )}
                  </div>
                  <button type="button" onClick={() => setOrdem((o) => (o === "recentes" ? "antigos" : "recentes"))} aria-label={`Ordem: ${ordem === "recentes" ? "mais recentes" : "mais antigos"} primeiro. Trocar.`} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-sunken px-4 text-sm font-semibold hover:text-link">
                    {ordem === "recentes" ? <ArrowDownWideNarrow className="size-[17px]" aria-hidden /> : <ArrowUpWideNarrow className="size-[17px]" aria-hidden />}
                    <span className="hidden sm:inline">{ordem === "recentes" ? "Mais recentes" : "Mais antigos"}</span>
                  </button>
                </div>
              )}

              <div className="mt-5">
                {proxima && <Proxima i={proxima} enviar={enviar} />}
                {resto.length > 0 && (
                  <ul className={`space-y-2 ${proxima ? "mt-3" : ""}`}>
                    {resto.map((i) => i && <Linha key={`${i.tipo}-${i.id}`} i={i} enviar={enviar} />)}
                  </ul>
                )}
                {visiveis.length === 0 && (
                  <div className="rounded-3xl bg-surface px-5 py-10 text-center shadow-card">
                    <span aria-hidden className="missao-fig mx-auto size-13 place-items-center rounded-[17px] [--cor:#23925a]"><Check className="size-6" /></span>
                    <p className="mt-3.5 font-display text-[1.3rem] font-bold">{busca.trim() ? `Nada com “${busca.trim()}”` : tipo ? "Nada deste tipo aqui" : lista === "fila" ? "Fila em dia!" : "Nenhuma lida ainda"}</p>
                    <p className="mx-auto mt-1 max-w-md text-ink-soft">{busca.trim() || tipo ? "Tire o filtro para ver o resto." : lista === "fila" ? "Você leu tudo o que guardou. Que tal escolher a próxima?" : "Quando você ler uma matéria guardada, ela vem para cá sozinha."}</p>
                  </div>
                )}
              </div>
            </div>
            {sugestoes.length > 0 && (
              <aside aria-labelledby="guarde-tambem" className="lg:sticky lg:top-24">
                <h2 id="guarde-tambem" className="mb-2 font-display text-[1.4rem] leading-tight font-bold">Guarde também</h2>
                <ul>{sugestoes.map((p) => <Sugestao key={p.id} p={p} />)}</ul>
              </aside>
            )}
          </div>
        )}
      </div>

      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-20 z-40 flex justify-center px-4 lg:bottom-6">
        {feito && (
          <p className="pointer-events-auto flex items-center gap-1 rounded-full bg-ink py-1 pr-1 pl-5 text-sm text-paper shadow-card">
            {RECADO[feito.acao]}
            <button type="button" onClick={desfazer} className="min-h-10 px-3 font-bold underline underline-offset-4">
              Desfazer
            </button>
            <button type="button" onClick={() => setFeito(null)} aria-label="Fechar aviso" className="grid size-10 place-items-center rounded-full opacity-70 hover:opacity-100">
              <X className="size-4" aria-hidden />
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

/** A primeira da fila, em capa grande. */
function Proxima({ i, enviar }: { i: SalvoNaTela; enviar: (a: Acao, i: SalvoNaTela) => void }) {
  const vidro = "relative inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white/15 px-4 font-semibold whitespace-nowrap max-[359px]:px-3 backdrop-blur-sm transition hover:bg-white/25";
  return (
    <article className="group relative flex min-h-90 flex-col justify-end overflow-hidden rounded-3xl bg-night text-white sm:min-h-105">
      {i.imagem && <img src={mini(i.imagem, 960)} alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover object-[50%_25%] transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none" />}
      <div className={SOMBRA} aria-hidden />
      <div className="z-1 p-4 pt-24 sm:p-7 sm:pt-24">
        <p className="text-sm font-semibold text-[#ffd9d2]">Próxima da fila</p>
        <h2 className="mt-1 max-w-[22em] font-display text-2xl leading-[1.12] font-bold text-balance sm:text-[2rem]">
          <Link to={i.url} className="line-clamp-4 after:absolute after:inset-0">{i.titulo}</Link>
        </h2>
        <p className="mt-2 text-sm text-[#e6dcdc]">{detalhe(i)}, <span className="whitespace-nowrap">guardada {i.ha}</span></p>
        <div className="mt-4 flex items-center gap-2 max-[359px]:gap-1.5">
          <Link to={i.url} tabIndex={-1} aria-hidden className={`${BOTAO_BRANCO} relative`}>Ler agora</Link>
          <button type="button" onClick={() => enviar("lida", i)} className={vidro}><Check className="size-5" aria-hidden /> Já li</button>
          <button type="button" onClick={() => enviar("remover", i)} aria-label={`Tirar “${i.titulo}” dos salvos`} title="Tirar dos salvos" className={`${vidro} w-12 px-0!`}><BookmarkX className="size-5" aria-hidden /></button>
        </div>
      </div>
    </article>
  );
}

function Linha({ i, enviar }: { i: SalvoNaTela; enviar: (a: Acao, i: SalvoNaTela) => void }) {
  const botao = "relative inline-flex h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full text-sm font-semibold text-ink-soft transition-colors hover:bg-sunken hover:text-link";
  return (
    <li className="group relative flex gap-3.5 rounded-3xl bg-surface p-3 shadow-card sm:items-center sm:gap-5">
      <span className={`h-24 w-24 shrink-0 overflow-hidden rounded-2xl sm:h-27 sm:w-44 ${i.lidaEm ? "opacity-60" : ""}`}>
        <Capa src={i.imagem} largura={640} className="size-full transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:gap-3">
        <div className="min-w-0 flex-1 pt-0.5">
          <h2 className="font-sans text-[15px] leading-snug font-semibold sm:text-lg">
            <Link to={i.url} className="line-clamp-3 after:absolute after:inset-0 group-hover:underline sm:line-clamp-2">{i.titulo}</Link>
          </h2>
          <p className="mt-1 text-[0.8rem] text-ink-soft sm:text-sm">{detalhe(i)}</p>
        </div>
        <div className="mt-auto -mb-1.5 -ml-3 flex items-center justify-between sm:m-0">
          {i.lidaEm ? (
            <button type="button" onClick={() => enviar("fila", i)} aria-label={`Voltar “${i.titulo}” para a fila`} className={`${botao} px-3`}><Undo2 className="size-5" aria-hidden /> Voltar à fila</button>
          ) : (
            <button type="button" onClick={() => enviar("lida", i)} aria-label={`Marcar “${i.titulo}” como lida`} className={`${botao} px-3`}><Check className="size-5" aria-hidden /> Já li</button>
          )}
          <button type="button" onClick={() => enviar("remover", i)} aria-label={`Tirar “${i.titulo}” dos salvos`} title="Tirar dos salvos" className={botao}><BookmarkX className="size-5" aria-hidden /></button>
        </div>
      </div>
    </li>
  );
}

/** Matéria em alta com o botão de guardar ao lado; guardou, ela entra na fila. */
function Sugestao({ p }: { p: PostCard }) {
  const envio = useFetcher();
  const indo = envio.state !== "idle";
  return (
    <li className="group relative flex items-center gap-3 border-b border-line py-3 last:border-0">
      <Capa src={p.image} largura={320} className="size-17 shrink-0 rounded-2xl" />
      <div className="min-w-0 flex-1">
        <h3 className="font-sans text-[15px] leading-snug font-semibold">
          <Link to={p.url} className="line-clamp-2 after:absolute after:inset-0 group-hover:underline">{p.title}</Link>
        </h3>
        <p className="mt-0.5 text-[0.8rem] text-ink-soft">{readingLabel(p.readingMinutes)}</p>
      </div>
      <button type="button" disabled={indo} onClick={() => envio.submit({ acao: "guardar", id: p.id }, { method: "post" })} aria-label={`Guardar “${p.title}”`} title="Guardar" className={`relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-full transition-colors ${indo ? "bg-brand-soft text-link" : "bg-sunken hover:text-link"}`}>
        {indo ? <BookmarkCheck className="size-5" aria-hidden /> : <Bookmark className="size-5" aria-hidden />}
      </button>
    </li>
  );
}

function Vazia({ sugestoes }: { sugestoes: PostCard[] }) {
  return (
    <div className="grid grid-cols-1 gap-9 lg:grid-cols-2 lg:items-start lg:gap-12">
      <div className="rounded-3xl bg-surface p-6 shadow-card sm:p-8">
        <span aria-hidden className="missao-fig size-13 place-items-center rounded-[17px] [--cor:#c0392b]"><Bookmark className="size-6" /></span>
        <h2 className="mt-4 font-display text-2xl leading-tight font-bold">Sua fila começa com um toque</h2>
        <p className="mt-2 text-ink-soft">
          Em qualquer notícia ou artigo, toque em <Bookmark className="inline size-[1.1em] align-[-0.15em] text-link" aria-label="Salvar" />, no alto da matéria. Ela espera aqui até você ler.
        </p>
        <Link to="/noticias" className={`${BOTAO_MARCA} mt-5`}>Ver notícias</Link>
      </div>
      {sugestoes.length > 0 && (
        <section aria-labelledby="para-comecar">
          <h2 id="para-comecar" className="mb-2 font-display text-[1.4rem] leading-tight font-bold">Boas para começar</h2>
          <ul>{sugestoes.map((p) => <Sugestao key={p.id} p={p} />)}</ul>
        </section>
      )}
    </div>
  );
}
