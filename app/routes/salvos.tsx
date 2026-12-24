// Salvos (/salvos): as notícias, artigos e posts de blog que a pessoa guardou. Só para quem está logado.
// Estrutura do site antigo (SavedItemsTab): abas por tipo, busca, ordem, grupos por período e "Desfazer".
import { useState } from "react";
import { data, Link, redirect, useFetcher } from "react-router";
import { ArrowDownWideNarrow, ArrowUpWideNarrow, Bookmark, BookmarkX, BookOpen, Layers, Newspaper, PenSquare, Search, X, type LucideIcon } from "lucide-react";
import type { Route } from "./+types/salvos";
import { BOTAO_MARCA, Vazio } from "~/components/base";
import { PageHeader } from "~/components/PageHeader";
import { mini } from "~/lib/images";
import { timeAgo } from "~/lib/format";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import { agruparSalvos, filtrarSalvos, periodoDe, ROTULO_SALVO, type AbaSalvos, type OrdemSalvos, type SalvoNaTela, type TipoSalvo } from "~/lib/salvos";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { sameOrigin } from "~/server/http.server";
import { devolverSalvo, listarSalvos, removerSalvo } from "~/server/perfil/salvos.server";
import { portaoSistema, sistemaAbertoPara } from "~/server/sistemas/sistemas.server";

export const meta = () => [{ title: "Salvos | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }];

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "salvos");
  const u = await obterUsuarioLogado(request);
  if (!u) throw redirect("/login?redirect=/salvos");
  // Blog fechado: os posts dele dariam 404. Ficam guardados e voltam a aparecer quando o Blog abrir.
  const blog = await sistemaAbertoPara(request, "blog");
  const agora = new Date();
  const itens = (await listarSalvos(u.userId, { blog })).map((i): SalvoNaTela => ({ ...i, periodo: periodoDe(i.quando, agora), ha: timeAgo(i.quando, agora) }));
  return { itens, blog };
}

export async function action({ request }: Route.ActionArgs) {
  await portaoSistema(request, "salvos");
  const u = await obterUsuarioLogado(request);
  if (!u) throw redirect("/login?redirect=/salvos");
  if (!sameOrigin(request)) throw data("Origem inválida", { status: 403 });
  const f = await request.formData();
  const [tipo, id] = [String(f.get("tipo") ?? ""), String(f.get("id") ?? "")];
  if (f.get("acao") === "devolver") await devolverSalvo(u.userId, tipo, id, String(f.get("quando") ?? ""));
  else await removerSalvo(u.userId, tipo, id);
  return { ok: true };
}

const ICONE: Record<AbaSalvos, LucideIcon> = { tudo: Layers, noticia: Newspaper, artigo: BookOpen, blog: PenSquare };
const COR: Record<TipoSalvo, string> = { noticia: "text-brand dark:text-glow", artigo: "text-ok", blog: "text-info" };
const VAZIO: Record<AbaSalvos, { texto: string; para: string; botao: string }> = {
  tudo: { texto: "Você ainda não salvou nada. Use o botão “Salvar” de uma notícia ou artigo para guardar aqui.", para: "/noticias", botao: "Ver notícias" },
  noticia: { texto: "Nenhuma notícia salva ainda.", para: "/noticias", botao: "Ver notícias" },
  artigo: { texto: "Nenhum artigo salvo ainda.", para: "/artigos", botao: "Ver artigos" },
  blog: { texto: "Nenhum post de blog salvo ainda.", para: "/blog", botao: "Ver o blog" },
};

export default function Salvos({ loaderData }: Route.ComponentProps) {
  const { itens, blog } = loaderData;
  const [aba, setAba] = useState<AbaSalvos>("tudo");
  const [busca, setBusca] = useState("");
  const [ordem, setOrdem] = useState<OrdemSalvos>("recentes");
  const [removido, setRemovido] = useState<SalvoNaTela | null>(null);
  const envio = useFetcher();

  const abas: { chave: AbaSalvos; rotulo: string }[] = [
    { chave: "tudo", rotulo: "Tudo" },
    { chave: "noticia", rotulo: "Notícias" },
    { chave: "artigo", rotulo: "Artigos" },
    ...(blog ? [{ chave: "blog" as const, rotulo: "Blog" }] : []),
  ];
  const total = (a: AbaSalvos) => (a === "tudo" ? itens.length : itens.filter((i) => i.tipo === a).length);
  // Enquanto o servidor responde, o item tirado já some da lista.
  const saindo = envio.formData?.get("acao") === "remover" ? envio.formData.get("id") : null;
  const visiveis = filtrarSalvos(itens, { aba, busca, ordem }).filter((i) => i.id !== saindo);

  function enviar(acao: "remover" | "devolver", i: SalvoNaTela) {
    envio.submit({ acao, tipo: i.tipo, id: i.id, quando: i.quando }, { method: "post" });
    setRemovido(acao === "remover" ? i : null);
  }

  return (
    <div>
      <PageHeader label="Sua conta" title="Seus" destaque="salvos" intro="Tudo o que você guardou para ler depois." />
      <div className={`${PAGINA_SEM_TOPO} space-y-4`}>
        <div role="group" aria-label="Filtrar por tipo" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:rounded-2xl sm:border sm:border-line sm:bg-surface sm:p-1.5">
          {abas.map(({ chave, rotulo }) => {
            const on = aba === chave;
            const Icone = ICONE[chave];
            return (
              <button
                key={chave}
                type="button"
                aria-pressed={on}
                onClick={() => setAba(chave)}
                className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-sm font-bold sm:flex-1 ${on ? "border-transparent bg-gradient-brand shadow-glow" : "border-line bg-surface text-ink-soft hover:bg-sunken hover:text-ink sm:border-transparent"}`}
              >
                <Icone className="size-4 shrink-0" aria-hidden /> {rotulo}
                <span className={`rounded-full px-1.5 text-[0.7rem] font-semibold tabular-nums ${on ? "bg-black/20" : "bg-sunken"}`}>{total(chave)}</span>
              </button>
            );
          })}
        </div>

        {itens.length > 0 && (
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
              <input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por título, texto ou autor"
                aria-label="Buscar nos salvos"
                className="h-11 w-full rounded-xl border border-line bg-surface pr-11 pl-10 text-[1rem] focus:ring-2 focus:ring-link/40 focus:outline-none"
              />
              {busca && (
                <button type="button" onClick={() => setBusca("")} aria-label="Limpar busca" className="absolute top-0 right-0 grid size-11 place-items-center text-ink-soft hover:text-ink">
                  <X className="size-4" aria-hidden />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setOrdem((o) => (o === "recentes" ? "antigos" : "recentes"))}
              aria-label={`Ordem: ${ordem === "recentes" ? "mais recentes" : "mais antigos"} primeiro. Trocar.`}
              className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-[0.85rem] font-semibold text-ink-soft hover:text-ink"
            >
              {ordem === "recentes" ? <ArrowDownWideNarrow className="size-4" aria-hidden /> : <ArrowUpWideNarrow className="size-4" aria-hidden />}
              <span className="hidden sm:inline">{ordem === "recentes" ? "Mais recentes" : "Mais antigos"}</span>
            </button>
          </div>
        )}

        {visiveis.length === 0 ? (
          <Vazio icone={Bookmark}>
            {busca.trim() ? (
              <p>
                Nada encontrado para “{busca.trim()}”.{" "}
                <button type="button" onClick={() => setBusca("")} className="font-semibold text-brand hover:underline dark:text-glow">
                  Limpar busca
                </button>
              </p>
            ) : (
              <>
                <p className="mb-5">{VAZIO[aba].texto}</p>
                <Link to={VAZIO[aba].para} className={BOTAO_MARCA}>
                  {VAZIO[aba].botao}
                </Link>
              </>
            )}
          </Vazio>
        ) : (
          <div className="space-y-6">
            {agruparSalvos(visiveis).map((g) => (
              <section key={g.periodo} aria-label={g.periodo}>
                <h2 className="mb-2 font-sans text-[0.72rem] font-bold tracking-[0.12em] text-ink-soft uppercase">
                  {g.periodo} <span className="font-semibold tracking-normal">· {g.itens.length}</span>
                </h2>
                <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {g.itens.map((i) => (
                    <CartaoSalvo key={`${i.tipo}-${i.id}`} i={i} comTipo={aba === "tudo"} aoTirar={() => enviar("remover", i)} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>

      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-20 z-40 flex justify-center px-4 lg:bottom-6">
        {removido && (
          <p className="pointer-events-auto flex items-center gap-2 rounded-full border border-line bg-surface py-1 pr-1 pl-5 text-sm shadow-card">
            Removido dos salvos.
            <button type="button" onClick={() => enviar("devolver", removido)} className="min-h-10 px-2 font-bold text-brand hover:underline dark:text-glow">
              Desfazer
            </button>
            <button type="button" onClick={() => setRemovido(null)} aria-label="Fechar aviso" className="grid size-10 place-items-center rounded-full text-ink-soft hover:bg-sunken">
              <X className="size-4" aria-hidden />
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

/** Miniatura à esquerda e texto à direita. O botão de tirar fica sempre visível (no toque não existe "passar o mouse"). */
function CartaoSalvo({ i, comTipo, aoTirar }: { i: SalvoNaTela; comTipo: boolean; aoTirar: () => void }) {
  const Icone = ICONE[i.tipo];
  return (
    <li className="group relative overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-colors hover:border-brand/40">
      <Link to={i.url} className="flex h-full gap-3 p-2.5 sm:gap-4 sm:p-3">
        <span className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-sunken sm:h-[6.5rem] sm:w-40">
          {i.imagem ? (
            <img src={mini(i.imagem, 640)} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" />
          ) : (
            <span className="grid size-full place-items-center bg-gradient-to-br from-brand/15 to-transparent">
              <Icone className="size-8 text-ink-soft/60" aria-hidden />
            </span>
          )}
          {comTipo && (
            <span className={`absolute top-1.5 left-1.5 inline-flex items-center gap-1 rounded-md border border-line bg-surface/90 px-1.5 py-0.5 text-[0.7rem] font-bold ${COR[i.tipo]}`}>
              <Icone className="size-3" aria-hidden /> <span className="sr-only sm:not-sr-only">{ROTULO_SALVO[i.tipo]}</span>
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1 py-0.5 pr-10">
          <span className="line-clamp-2 font-display leading-snug font-bold">{i.titulo}</span>
          {i.resumo && <span className="mt-1 line-clamp-2 text-[0.8rem] text-ink-soft">{i.resumo}</span>}
          <span className="mt-1.5 block truncate text-[0.75rem] text-ink-soft">
            {i.autor ? `@${i.autor} · ` : ""}salvo {i.ha}
          </span>
        </span>
      </Link>
      <button type="button" onClick={aoTirar} aria-label={`Tirar “${i.titulo}” dos salvos`} title="Tirar dos salvos" className="absolute top-1 right-1 grid size-11 place-items-center rounded-full text-ink-soft hover:bg-sunken hover:text-brand">
        <BookmarkX className="size-5" aria-hidden />
      </button>
    </li>
  );
}
