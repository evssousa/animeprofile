// /quartos: a aba Visitar do Quarto Otaku: a escolha da equipe, os quartos (Em alta, Mais curtidos e Novos) e pessoas para conhecer. Igual para todos (não lê a sessão); noindex enquanto o volume é pequeno.
import { Link } from "react-router";
import { ChevronLeft, ChevronRight, DoorOpen } from "lucide-react";
import type { Route } from "./+types/quartos";
import { Vazio } from "~/components/base";
import { Rosto } from "~/components/mundo/social/apoio";
import { GradeQuartos } from "~/components/mundo/social/CartaoQuarto";
import { PALCO_MARCA } from "~/components/mundo/social/HubQuarto";
import { PessoasParaConhecer } from "~/components/mundo/social/PessoasParaConhecer";
import { TopoQuarto } from "~/components/mundo/usuario/TopoQuarto";
import { FaixaFim } from "~/components/news/FaixaFim";
import { ABAS_VITRINE, lerAba, paginaValida } from "~/lib/mundo/vitrine";
import { listarVitrine, type CartaoQuarto } from "~/server/mundo/social.server";
import { hasDatabase } from "~/server/db.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";
import { PAGINA_SEM_TOPO } from "~/lib/layout";

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "quarto");
  const url = new URL(request.url);
  const aba = lerAba(url.searchParams.get("aba"));
  const pagina = paginaValida(url.searchParams.get("pagina"));
  const r = hasDatabase() ? await listarVitrine({ aba, pagina }).catch(() => ({ destaques: [], itens: [], temMais: false })) : { destaques: [], itens: [], temMais: false };
  return { aba, pagina, ...r };
}

export const meta = () => [{ title: "Quartos otaku da comunidade | Anime Profile" }, { name: "robots", content: "noindex, follow" }];

const PAGINAR = "inline-flex h-11 items-center gap-1 rounded-full bg-sunken px-5 text-sm font-semibold hover:text-link";

/** O quarto escolhido pela equipe, grande, com a foto sobre o palco creme. */
function Escolhido({ q }: { q: CartaoQuarto }) {
  const to = `/u/${q.username}/quarto`;
  return (
    <section aria-label="Escolha da equipe" className="palco-creme relative overflow-hidden max-sm:-mx-4 sm:rounded-[30px]">
      <Link to={to} aria-hidden tabIndex={-1} className="grid place-items-center px-3 pt-4 lg:px-6 lg:pt-6 lg:pb-8">
        {q.fotoUrl && <img src={q.fotoUrl} alt="" width={1200} height={900} className="palco-foto h-auto w-full max-w-[600px] scale-[1.18]" />}
      </Link>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 pt-3.5 pb-4.5 lg:absolute lg:inset-x-0 lg:bottom-0 lg:px-6 lg:py-5">
        <div className="flex min-w-0 items-center gap-3">
          <Rosto url={q.retrato} nome={q.nome} tamanho="size-[46px]" className="!ring-0" />
          <div className="min-w-0">
            <p className="text-sm text-[#6b5a50]">Escolha da equipe</p>
            <h2 className="truncate font-display text-xl leading-tight font-bold lg:text-2xl">Quarto de {q.nome}</h2>
          </div>
        </div>
        <Link to={to} className={PALCO_MARCA}><DoorOpen className="size-[18px]" aria-hidden />Entrar</Link>
      </div>
    </section>
  );
}

export default function Quartos({ loaderData: d }: Route.ComponentProps) {
  const href = (aba: string, pagina = 1) => `/quartos?aba=${aba}${pagina > 1 ? `&pagina=${pagina}` : ""}`;
  const escolhido = d.pagina === 1 ? d.destaques[0] : undefined;
  return (
    <>
      <TopoQuarto aba="visitar" />
      <div className={`${PAGINA_SEM_TOPO} flex flex-col gap-10 lg:gap-14`}>
        {escolhido && <Escolhido q={escolhido} />}
        <section aria-label="Quartos">
          <nav aria-label="Ordem dos quartos" className="mb-5">
            <ul className="flex gap-1.5 sm:gap-2">
              {ABAS_VITRINE.map((a) => (
                <li key={a.id}>
                  <Link to={href(a.id)} preventScrollReset aria-current={d.aba === a.id ? "page" : undefined} className={`inline-flex h-11 items-center rounded-full px-4.5 text-sm font-semibold whitespace-nowrap max-[359px]:px-3 ${d.aba === a.id ? "bg-ink text-paper" : "bg-sunken hover:text-link"}`}>{a.rotulo}</Link>
                </li>
              ))}
            </ul>
          </nav>
          {d.itens.length === 0 ? (
            <Vazio>{d.aba === "mais-curtidos" ? "Nenhum quarto recebeu curtidas ainda. Entre em um e dê a primeira." : "Nenhum quarto por aqui ainda. Decore o seu e seja o primeiro!"}</Vazio>
          ) : (
            <GradeQuartos quartos={d.itens} />
          )}
          {(d.pagina > 1 || d.temMais) && (
            <div className="mt-7 flex justify-center gap-2">
              {d.pagina > 1 && <Link to={href(d.aba, d.pagina - 1)} className={PAGINAR}><ChevronLeft className="size-4" aria-hidden /> Anteriores</Link>}
              {d.temMais && <Link to={href(d.aba, d.pagina + 1)} className={PAGINAR}>Mais quartos <ChevronRight className="size-4" aria-hidden /></Link>}
            </div>
          )}
        </section>
        <PessoasParaConhecer />
        <FaixaFim />
      </div>
    </>
  );
}
