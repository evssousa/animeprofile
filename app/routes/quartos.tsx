// /quartos: a vitrine dos quartos otaku (docs/plano-quarto-otaku-social.md): escolhidos pela equipe e as abas Em alta, Mais
// curtidos e Novos. Igual para todos (não lê a sessão); noindex enquanto o volume é pequeno.
import { Link } from "react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Route } from "./+types/quartos";
import { Eyebrow, Vazio } from "~/components/base";
import { BrilhoTopo } from "~/components/BrilhoTopo";
import { CartaoQuarto } from "~/components/mundo/social/CartaoQuarto";
import { ABAS_VITRINE, lerAba, paginaValida } from "~/lib/mundo/vitrine";
import { listarVitrine } from "~/server/mundo/social.server";
import { hasDatabase } from "~/server/db.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";
import { PAGINA } from "~/lib/layout";

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "quarto");
  const url = new URL(request.url);
  const aba = lerAba(url.searchParams.get("aba"));
  const pagina = paginaValida(url.searchParams.get("pagina"));
  const r = hasDatabase() ? await listarVitrine({ aba, pagina }).catch(() => ({ destaques: [], itens: [], temMais: false })) : { destaques: [], itens: [], temMais: false };
  return { aba, pagina, ...r };
}

export const meta = () => [{ title: "Quartos otaku da comunidade | Anime Profile" }, { name: "robots", content: "noindex, follow" }];

export default function Quartos({ loaderData: d }: Route.ComponentProps) {
  const href = (aba: string, pagina = 1) => `/quartos?aba=${aba}${pagina > 1 ? `&pagina=${pagina}` : ""}`;
  return (
    <div className={`${PAGINA} relative flex flex-col gap-8`}>
      <BrilhoTopo />
      <header className="relative">
        <Eyebrow>Quarto Otaku</Eyebrow>
        <h1 className="mt-1 font-display text-3xl font-bold md:text-4xl">
          Quartos da <span className="text-gradient-brand">comunidade</span>
        </h1>
        <p className="mt-2 max-w-2xl text-ink-soft">Entre, curta e mande um abraço pelo seu boneco. Os quartos aparecem aqui quando têm foto e pelo menos 5 peças.</p>
      </header>

      {d.destaques.length > 0 && d.pagina === 1 && (
        <section aria-labelledby="h-equipe">
          <h2 id="h-equipe" className="mb-3 font-display text-xl font-bold">
            Escolhidos pela equipe
          </h2>
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {d.destaques.map((q) => (
              <CartaoQuarto key={q.username} q={q} />
            ))}
          </ul>
        </section>
      )}

      <section aria-label="Vitrine">
        <nav aria-label="Ordenar quartos" className="mb-4 flex flex-wrap gap-2">
          {ABAS_VITRINE.map((a) => (
            <Link
              key={a.id}
              to={href(a.id)}
              aria-current={d.aba === a.id ? "page" : undefined}
              className={`inline-flex h-10 items-center rounded-xl border px-4 text-[0.85rem] font-semibold transition ${d.aba === a.id ? "border-transparent bg-gradient-brand text-white shadow-glow" : "border-line bg-surface text-ink-soft hover:border-brand/40 hover:text-ink"}`}
            >
              {a.rotulo}
            </Link>
          ))}
        </nav>
        {d.itens.length === 0 ? (
          <Vazio>
            {d.aba === "novos" ? "Nenhum quarto na vitrine ainda. Decore o seu e seja o primeiro!" : "Nenhum quarto com curtidas por aqui ainda. Veja os novos e dê a primeira curtida."}
          </Vazio>
        ) : (
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
            {d.itens.map((q, i) => (
              <CartaoQuarto key={q.username} q={q} posicao={d.aba !== "novos" && d.pagina === 1 ? i : undefined} />
            ))}
          </ul>
        )}
        {(d.pagina > 1 || d.temMais) && (
          <div className="mt-6 flex justify-center gap-2">
            {d.pagina > 1 && (
              <Link to={href(d.aba, d.pagina - 1)} className="inline-flex h-10 items-center gap-1 rounded-full border border-line px-4 text-[0.85rem] font-semibold hover:bg-sunken">
                <ChevronLeft className="size-4" aria-hidden /> Anteriores
              </Link>
            )}
            {d.temMais && (
              <Link to={href(d.aba, d.pagina + 1)} className="inline-flex h-10 items-center gap-1 rounded-full border border-line px-4 text-[0.85rem] font-semibold hover:bg-sunken">
                Mais quartos <ChevronRight className="size-4" aria-hidden />
              </Link>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
