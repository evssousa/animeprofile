// Pessoas (/pessoas): procurar gente pelo nome, quem combina comigo e quem acabou de chegar (docs/plano-pessoas.md, fatia 3).
import { useEffect, useRef, useState } from "react";
import { Form, Link, useNavigation, useSubmit } from "react-router";
import { Heart, Search, SearchX, Users, X } from "lucide-react";
import type { Route } from "./+types/pessoas";
import { BOTAO_MARCA, BOTAO_SECUNDARIO, Vazio } from "~/components/base";
import { Cabecalho } from "~/components/home/Cabecalho";
import { useSistemas } from "~/components/layout/UserMenu";
import { PageHeader } from "~/components/PageHeader";
import { CartaoPessoa } from "~/components/social/CartaoPessoa";
import { useDispensados } from "~/components/social/usar-dispensados";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { recursosAbertos } from "~/server/loja/recursos.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";
import { NA_PAGINA, pessoasParaConhecer, procurarPessoas, type PessoaDaChegada } from "~/server/social/chegada.server";

const MIN_LETRAS = 2;
/** Duas fileiras no computador; o resto abre no "Mostrar mais". */
const DE_COMECO = 10;
const GRADE = "grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4 xl:grid-cols-5";

export const meta = () => [{ title: "Pessoas | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }];

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "amigos");
  const u = await obterUsuarioLogado(request);
  if (!u) return { sessao: false as const };
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 60);
  const abertos = await recursosAbertos(request);
  if (q.replace(/^@/, "").length >= MIN_LETRAS) return { sessao: true as const, q, achadas: await procurarPessoas(u.userId, q, abertos), combinam: [], novos: [] };
  return { sessao: true as const, q: "", achadas: null, ...(await pessoasParaConhecer(u.userId, abertos, NA_PAGINA)) };
}

export default function Pessoas({ loaderData: d }: Route.ComponentProps) {
  return (
    <>
      <PageHeader title="Pessoas" intro="Encontre gente que gosta dos mesmos animes que você.">
        {d.sessao && <Busca q={d.q} />}
      </PageHeader>
      <div className={`${PAGINA_SEM_TOPO} flex flex-col gap-10`}>{!d.sessao ? <SemConta /> : d.achadas ? <Achadas q={d.q} pessoas={d.achadas} /> : <Listas combinam={d.combinam} novos={d.novos} />}</div>
    </>
  );
}

/** Procura enquanto a pessoa digita; sem JavaScript, o Enter envia. */
function Busca({ q }: { q: string }) {
  const [texto, setTexto] = useState(q);
  const submit = useSubmit();
  const campo = useRef<HTMLInputElement>(null);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  const procurando = Boolean(useNavigation().location?.pathname.startsWith("/pessoas"));
  const enviado = useRef(q);
  useEffect(() => () => clearTimeout(espera.current), []);
  // Voltar e avançar do navegador trazem outra busca: o campo acompanha.
  useEffect(() => {
    if (q === enviado.current) return;
    enviado.current = q;
    setTexto(q);
  }, [q]);
  const procurar = (v: string, ms: number) => {
    setTexto(v);
    clearTimeout(espera.current);
    espera.current = setTimeout(() => {
      const novo = v.trim().replace(/^@/, "").length >= MIN_LETRAS ? v.trim() : "";
      if (novo === enviado.current) return;
      enviado.current = novo;
      void submit(novo ? { q: novo } : {}, { action: "/pessoas", replace: true, preventScrollReset: true });
    }, ms);
  };
  return (
    <Form role="search" action="/pessoas" className="mt-5" onSubmit={(e) => (e.preventDefault(), procurar(texto, 0))}>
      <label className="flex h-13 max-w-[520px] items-center gap-2.5 rounded-full bg-sunken pr-1.5 pl-4.5 outline-offset-2 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-link">
        <Search className={`size-5 shrink-0 text-ink-soft ${procurando ? "motion-safe:animate-pulse" : ""}`} aria-hidden />
        <span className="sr-only">Procurar por nome</span>
        <input ref={campo} name="q" value={texto} onChange={(e) => procurar(e.target.value, 350)} placeholder="Procurar por nome" autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="search" maxLength={60} className="h-full min-w-0 flex-1 bg-transparent text-base outline-none" />
        {texto && (
          <button type="button" onClick={() => (procurar("", 0), campo.current?.focus())} aria-label="Limpar a busca" className="grid size-10 shrink-0 place-items-center rounded-full hover:text-link">
            <X className="size-4.5" aria-hidden />
          </button>
        )}
      </label>
    </Form>
  );
}

function Achadas({ q, pessoas }: { q: string; pessoas: PessoaDaChegada[] }) {
  return (
    <section aria-labelledby="h-achadas">
      <Cabecalho id="h-achadas" titulo="Resultados" />
      <p role="status" className="sr-only">{pessoas.length === 1 ? "1 pessoa encontrada" : `${pessoas.length} pessoas encontradas`}</p>
      {pessoas.length ? (
        <ul className={GRADE}>{pessoas.map((p) => <CartaoPessoa key={p.username} p={p} />)}</ul>
      ) : (
        <Vazio icone={SearchX}>Ninguém com “{q}”. Confira se o nome está certo ou tente só o começo dele.</Vazio>
      )}
    </section>
  );
}

function Listas({ combinam, novos }: { combinam: PessoaDaChegada[]; novos: PessoaDaChegada[] }) {
  const { escondido, dispensar } = useDispensados();
  const [a, b] = [combinam, novos].map((l) => l.filter((p) => !escondido(p.username))) as [PessoaDaChegada[], PessoaDaChegada[]];
  const temAnimes = useSistemas()("animes-listas").visivel;
  return (
    <>
      {a.length > 0 && <Lista id="h-combinam" titulo="Combinam com você" pessoas={a} dispensar={dispensar} />}
      {b.length > 0 && <Lista id="h-novos" titulo="Acabaram de chegar" pessoas={b} dispensar={dispensar} />}
      {a.length === 0 && (
        <div className="flex flex-col items-center gap-4 rounded-3xl bg-surface px-5 py-9 text-center shadow-card">
          <Heart className="size-8 text-link" aria-hidden />
          <div>
            <h2 className="font-display text-xl font-bold">{b.length ? "Quer ver quem combina com você?" : "Ninguém para mostrar por enquanto"}</h2>
            <p className="mt-1.5 max-w-[46ch] text-ink-soft">Marque seus animes favoritos: mostramos aqui quem ama os mesmos.</p>
          </div>
          <Link to={temAnimes ? "/animes" : "/noticias"} className={BOTAO_MARCA}>{temAnimes ? "Escolher animes" : "Ver notícias"}</Link>
        </div>
      )}
    </>
  );
}

function Lista({ id, titulo, pessoas, dispensar }: { id: string; titulo: string; pessoas: PessoaDaChegada[]; dispensar: (username: string) => void }) {
  const [tudo, setTudo] = useState(false);
  const secao = useRef<HTMLElement>(null);
  const resto = pessoas.length - DE_COMECO;
  return (
    <section ref={secao} tabIndex={-1} aria-labelledby={id} className="outline-none">
      <Cabecalho id={id} titulo={titulo} />
      <ul className={GRADE}>
        {(tudo ? pessoas : pessoas.slice(0, DE_COMECO)).map((p) => (
          <CartaoPessoa key={p.username} p={p} onDispensar={() => (dispensar(p.username), secao.current?.focus({ preventScroll: true }))} />
        ))}
      </ul>
      {!tudo && resto > 0 && (
        <div className="mt-5 text-center">
          <button type="button" onClick={() => setTudo(true)} className={BOTAO_SECUNDARIO}>Mostrar mais {resto}</button>
        </div>
      )}
    </section>
  );
}

function SemConta() {
  const cadastro = useSistemas()("cadastro").visivel;
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl bg-surface px-5 py-10 text-center shadow-card">
      <Users className="size-9 text-link" aria-hidden />
      <div>
        <h2 className="font-display text-xl font-bold">Entre para ver quem combina com você</h2>
        <p className="mt-1.5 max-w-[46ch] text-ink-soft">Com uma conta, você marca seus animes favoritos e encontra quem ama os mesmos.</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2.5">
        <Link to="/login?redirect=/pessoas" className={BOTAO_MARCA}>Entrar</Link>
        {cadastro && <Link to="/cadastro" className={BOTAO_SECUNDARIO}>Criar conta</Link>}
      </div>
    </div>
  );
}
