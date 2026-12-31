// Pessoas (/pessoas): gente sugerida, com um pouco do perfil de cada uma. Abre pelo "Ver mais" da página inicial, fora do menu.
// Não é uma lista de usuários: mostra poucas por vez, em outra ordem a cada visita, e nunca diz quantas existem. docs/plano-pessoas.md.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Heart, RefreshCw, Users } from "lucide-react";
import type { Route } from "./+types/pessoas";
import { BOTAO_MARCA, BOTAO_SECUNDARIO } from "~/components/base";
import { useSistemas } from "~/components/layout/UserMenu";
import { PageHeader } from "~/components/PageHeader";
import { CartaoPessoaCompleto } from "~/components/social/CartaoPessoaCompleto";
import { useDispensados } from "~/components/social/usar-dispensados";
import { marcarVistos, novosPrimeiro } from "~/components/social/usar-vistos";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { recursosAbertos } from "~/server/loja/recursos.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";
import { pessoasComDetalhes, type PessoaCompleta } from "~/server/social/chegada.server";

const NA_TELA = 12;

export const meta = () => [{ title: "Pessoas para conhecer | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }];

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "amigos");
  const u = await obterUsuarioLogado(request);
  return { pessoas: u ? await pessoasComDetalhes(u.userId, await recursosAbertos(request)) : null };
}

export default function Pessoas({ loaderData: d }: Route.ComponentProps) {
  return (
    <>
      <PageHeader label="Comunidade" title="Pessoas para" destaque="conhecer" intro="Gente que gosta dos mesmos animes que você, quem acabou de chegar e mais da comunidade. As sugestões mudam a cada visita." />
      <div className={PAGINA_SEM_TOPO}>{d.pessoas ? <Sugeridas inicial={d.pessoas} /> : <SemConta />}</div>
    </>
  );
}

function Sugeridas({ inicial }: { inicial: PessoaCompleta[] }) {
  // A ordem é decidida uma vez, na chegada: seguir alguém não pode embaralhar a tela.
  const [todas, setTodas] = useState(inicial);
  const [pronta, setPronta] = useState(false);
  useLayoutEffect(() => {
    setTodas((l) => novosPrimeiro(l));
    setPronta(true);
  }, []);
  const [inicio, setInicio] = useState(0);
  const { escondido, dispensar } = useDispensados();
  const grade = useRef<HTMLUListElement>(null);
  const temAnimes = useSistemas()("animes-listas").visivel;
  const lista = todas.filter((p) => !escondido(p.username));
  const visiveis = Array.from({ length: Math.min(NA_TELA, lista.length) }, (_, i) => lista[(inicio + i) % lista.length]!);
  const naTela = visiveis.map((p) => p.username).join(" ");
  useEffect(() => {
    if (pronta && naTela) marcarVistos(naTela.split(" "));
  }, [pronta, naTela]);
  if (!lista.length)
    return (
      <Aviso icone={<Heart className="size-8 text-link" aria-hidden />} titulo="Ninguém para sugerir agora" texto="Marque seus animes favoritos: mostramos aqui quem ama os mesmos.">
        <Link to={temAnimes ? "/animes" : "/noticias"} className={BOTAO_MARCA}>{temAnimes ? "Escolher animes" : "Ver notícias"}</Link>
      </Aviso>
    );
  const outras = () => {
    setInicio((v) => (v + NA_TELA) % lista.length);
    grade.current?.focus({ preventScroll: true });
    grade.current?.scrollIntoView({ block: "start" });
  };
  return (
    <>
      <ul ref={grade} tabIndex={-1} aria-label="Pessoas sugeridas" className="grid scroll-mt-24 grid-cols-2 gap-3 outline-none sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
        {visiveis.map((p) => <CartaoPessoaCompleto key={p.username} p={p} onDispensar={() => (dispensar(p.username), grade.current?.focus({ preventScroll: true }))} />)}
      </ul>
      {lista.length > NA_TELA && (
        <div className="mt-7 text-center">
          <button type="button" onClick={outras} className={BOTAO_SECUNDARIO}><RefreshCw className="size-4" aria-hidden /> Ver outras pessoas</button>
        </div>
      )}
    </>
  );
}

function Aviso({ icone, titulo, texto, children }: { icone: React.ReactNode; titulo: string; texto: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl bg-surface px-5 py-10 text-center shadow-card">
      {icone}
      <div>
        <h2 className="font-display text-xl font-bold">{titulo}</h2>
        <p className="mt-1.5 max-w-[46ch] text-ink-soft">{texto}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2.5">{children}</div>
    </div>
  );
}

function SemConta() {
  const cadastro = useSistemas()("cadastro").visivel;
  return (
    <Aviso icone={<Users className="size-9 text-link" aria-hidden />} titulo="Entre para ver quem combina com você" texto="Com uma conta, você marca seus animes favoritos e encontra quem ama os mesmos.">
      <Link to="/login?redirect=/pessoas" className={BOTAO_MARCA}>Entrar</Link>
      {cadastro && <Link to="/cadastro" className={BOTAO_SECUNDARIO}>Criar conta</Link>}
    </Aviso>
  );
}
