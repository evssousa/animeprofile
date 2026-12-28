// Painel do Feed (/admin/feed): publicações denunciadas, ocultas e recentes, e as perguntas do dia. docs/plano-feed.md.
import { useState } from "react";
import { Link, useFetcher } from "react-router";
import { ExternalLink } from "lucide-react";
import type { Route } from "./+types/feed";
import { Abas, Aviso, Botao, Cabecalho, Cartao, Confirmar, Numero, Selo, Vazio } from "~/components/admin/ui";
import { adminMeta } from "~/lib/admin-meta";
import { ROTULO_MOTIVO, type MotivoComentario } from "~/lib/comentarios-regras";
import { mini } from "~/lib/images";
import { requireAdmin } from "~/server/auth/viewer.server";
import { apagarPelaEquipe, ativarPergunta, criarPergunta, filaFeed, numerosFeed, ocultarPublicacao, perguntas, reexibirPublicacao, usarAmanha, type AbaFeed, type LinhaFeed, type LinhaPergunta } from "~/server/feed/moderacao.server";

export const meta = () => adminMeta("Feed");
const ABAS: AbaFeed[] = ["denunciadas", "ocultas", "recentes", "perguntas"];

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const sp = new URL(request.url).searchParams;
  const numeros = await numerosFeed();
  const pedida = sp.get("aba") as AbaFeed | null;
  const aba: AbaFeed = pedida && ABAS.includes(pedida) ? pedida : numeros.denunciadas > 0 ? "denunciadas" : "recentes";
  const pagina = Math.max(1, Number(sp.get("pagina")) || 1);
  if (aba === "perguntas") return { numeros, aba, pagina, linhas: [] as LinhaFeed[], mais: false, perguntas: await perguntas() };
  return { numeros, aba, pagina, ...(await filaFeed(aba, pagina)), perguntas: null };
}

type Resp = { ok: boolean; msg: string };
export async function action({ request }: Route.ActionArgs): Promise<Resp> {
  const viewer = await requireAdmin(request);
  const f = await request.formData();
  const campo = (k: string) => String(f.get(k) ?? "");
  const acoes: Record<string, () => Promise<{ ok: true } | { ok: false; erro: string }>> = {
    ocultar: () => ocultarPublicacao(campo("id"), campo("motivo"), viewer.id),
    reexibir: () => reexibirPublicacao(campo("id"), viewer.id),
    apagar: () => apagarPelaEquipe(campo("id"), campo("motivo")),
    "pergunta-criar": () => criarPergunta(campo("texto")),
    "pergunta-ligar": () => ativarPergunta(Number(campo("id")), campo("ativa") === "1"),
    "pergunta-amanha": () => usarAmanha(Number(campo("id"))),
  };
  const intent = campo("intent");
  if (!Object.hasOwn(acoes, intent)) return { ok: false, msg: "Ação desconhecida." };
  const r = await acoes[intent]();
  return r.ok ? { ok: true, msg: "Feito." } : { ok: false, msg: r.erro };
}

const quando = (s: string) => new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(s));
type Alvo = { tipo: "ocultar" | "apagar"; id: string };

function Linha({ p, onAcao }: { p: LinhaFeed; onAcao: (a: Alvo) => void }) {
  const f = useFetcher<Resp>();
  const ocupado = f.state !== "idle";
  return (
    <li className="rounded-2xl border border-line bg-surface p-3 shadow-card sm:p-4">
      <div className="flex flex-wrap items-center gap-2 text-[0.85rem]">
        <b>{p.autor.nome}</b>
        {p.autor.username && <span className="text-ink-soft">@{p.autor.username}</span>}
        <Link to={`/admin/users/${p.autor.id}`} className="py-1.5 font-semibold underline">Ver conta</Link>
        <span className="text-ink-soft">{quando(p.criadoEm)}</span>
        {p.oculta && <Selo tom="aviso">Oculta</Selo>}
        {p.spoiler && <Selo>Spoiler</Selo>}
        {p.denuncias.length > 0 && <Selo tom="erro">{p.denuncias.length} {p.denuncias.length === 1 ? "denúncia" : "denúncias"}</Selo>}
      </div>
      {p.texto && <p className="mt-2 text-[0.95rem] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]">{p.texto}</p>}
      {p.fotos.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{p.fotos.map((u) => <a key={u} href={u} target="_blank" rel="noreferrer"><img src={mini(u, 320)} alt="Foto da publicação" loading="lazy" className="size-24 rounded-lg object-cover" /></a>)}</div>}
      {p.extra && <p className="mt-2 text-[0.82rem] text-ink-soft">{p.extra}</p>}
      <p className="mt-1 text-[0.82rem] text-ink-soft">{p.curtidas} {p.curtidas === 1 ? "curtida" : "curtidas"}, {p.respostas} {p.respostas === 1 ? "resposta" : "respostas"}</p>
      {p.oculta && p.motivoOculta && <p className="mt-2 text-[0.82rem] text-warn">Motivo: {p.motivoOculta}{p.automatica && " (automático)"}</p>}
      {p.denuncias.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1 rounded-lg bg-brand-soft p-3 text-[0.82rem]" aria-label="Denúncias abertas">
          {p.denuncias.map((d, i) => <li key={i}><b>{ROTULO_MOTIVO[d.motivo as MotivoComentario] ?? d.motivo}</b>{d.nota ? `: ${d.nota}` : ""} <span className="text-ink-soft">({quando(d.quando)})</span></li>)}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {(p.oculta || p.denuncias.length > 0) && <Botao variante="fantasma" ocupado={ocupado} onClick={() => f.submit({ intent: "reexibir", id: p.id }, { method: "post" })}>{p.oculta ? "Reexibir" : "Descartar denúncias"}</Botao>}
        {!p.oculta && <Botao variante="fantasma" disabled={ocupado} onClick={() => onAcao({ tipo: "ocultar", id: p.id })}>Ocultar</Botao>}
        <Botao variante="perigo" disabled={ocupado} onClick={() => onAcao({ tipo: "apagar", id: p.id })}>Apagar</Botao>
        {!p.oculta && <a href={p.url} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-1 px-2 text-sm font-semibold underline"><ExternalLink className="size-3.5" aria-hidden /> Abrir</a>}
      </div>
      {f.data && !f.data.ok && <div className="mt-3"><Aviso tom="erro">{f.data.msg}</Aviso></div>}
    </li>
  );
}

function LinhaDaPergunta({ q, hoje, amanha }: { q: LinhaPergunta; hoje: boolean; amanha: boolean }) {
  const f = useFetcher<Resp>();
  const ocupado = f.state !== "idle";
  const uso = q.ultimo ? `Saiu em ${q.ultimo.split("-").reverse().join("/")}, ${q.respostas} ${q.respostas === 1 ? "resposta" : "respostas"}` : "Ainda não saiu";
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
      <div className="min-w-0 flex-1 basis-64">
        <p className={`font-semibold ${q.ativa ? "" : "text-ink-soft line-through"}`}>{q.texto}</p>
        <p className="mt-0.5 text-[0.82rem] text-ink-soft">{hoje ? "É a de hoje" : amanha ? "Escolhida para amanhã" : uso}</p>
        {f.data && !f.data.ok && <p role="alert" className="text-[0.82rem] text-link">{f.data.msg}</p>}
      </div>
      {q.ativa && !hoje && !amanha && <Botao variante="fantasma" ocupado={ocupado} onClick={() => f.submit({ intent: "pergunta-amanha", id: q.id }, { method: "post" })}>Usar amanhã</Botao>}
      <Botao variante="fantasma" disabled={ocupado} onClick={() => f.submit({ intent: "pergunta-ligar", id: q.id, ativa: q.ativa ? "0" : "1" }, { method: "post" })}>{q.ativa ? "Desligar" : "Ligar"}</Botao>
    </li>
  );
}

export default function AdminFeed({ loaderData: d }: Route.ComponentProps) {
  const [alvo, setAlvo] = useState<Alvo | null>(null);
  const [motivo, setMotivo] = useState("");
  const f = useFetcher<Resp>();
  const nova = useFetcher<Resp>();
  const href = (aba: AbaFeed, pagina = 1) => `/admin/feed?aba=${aba}${pagina > 1 ? `&pagina=${pagina}` : ""}`;
  const apagar = alvo?.tipo === "apagar";
  return (
    <div className="flex flex-col gap-6">
      <Cabecalho titulo="Feed" desc="Ocultar é reversível; apagar não. Três denúncias de contas diferentes ocultam sozinhas. As respostas são moderadas em Comentários." />
      <section aria-label="Números" className="grid grid-cols-3 gap-3">
        <Numero rotulo="Denunciadas" valor={d.numeros.denunciadas} />
        <Numero rotulo="Ocultas" valor={d.numeros.ocultas} />
        <Numero rotulo="Nas últimas 24 h" valor={d.numeros.hoje} />
      </section>
      <Abas ativo={d.aba} itens={[
        { id: "denunciadas", rotulo: "Denunciadas", href: href("denunciadas"), n: d.numeros.denunciadas },
        { id: "ocultas", rotulo: "Ocultas", href: href("ocultas"), n: d.numeros.ocultas },
        { id: "recentes", rotulo: "Recentes", href: href("recentes") },
        { id: "perguntas", rotulo: "Perguntas do dia", href: href("perguntas") },
      ]} />
      {f.data && !f.data.ok && <Aviso tom="erro">{f.data.msg}</Aviso>}
      {d.perguntas ? (
        <Cartao titulo="Perguntas do dia" dica="A que está há mais tempo sem sair é a próxima. A de hoje não muda, porque já pode ter resposta.">
          <nova.Form method="post" className="flex flex-wrap gap-2">
            <input type="hidden" name="intent" value="pergunta-criar" />
            <input key={nova.data?.ok ? d.perguntas.lista.length : "nova"} name="texto" required minLength={10} maxLength={160} aria-label="Pergunta nova" placeholder="Escreva uma pergunta nova" className="h-11 min-w-0 flex-1 basis-64 rounded-[10px] border border-line bg-surface px-3 text-base focus:border-ink-soft focus:outline-none" />
            <Botao type="submit" ocupado={nova.state !== "idle"}>Adicionar</Botao>
          </nova.Form>
          {nova.data && !nova.data.ok && <div className="mt-3"><Aviso tom="erro">{nova.data.msg}</Aviso></div>}
          <ul className="mt-3 divide-y divide-line">{d.perguntas.lista.map((q) => <LinhaDaPergunta key={q.id} q={q} hoje={q.texto === d.perguntas!.hoje} amanha={q.texto === d.perguntas!.amanha} />)}</ul>
        </Cartao>
      ) : d.linhas.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface shadow-card"><Vazio titulo="Nada por aqui" texto="Nenhuma publicação nesta aba." /></div>
      ) : (
        <ul className="flex flex-col gap-3">{d.linhas.map((p) => <Linha key={p.id} p={p} onAcao={(a) => (setMotivo(""), setAlvo(a))} />)}</ul>
      )}
      {(d.pagina > 1 || d.mais) && (
        <nav className="flex items-center justify-between text-[0.9rem]" aria-label="Páginas">
          {d.pagina > 1 ? <Link to={href(d.aba, d.pagina - 1)} className="py-2 font-bold underline">Mais novas</Link> : <span />}
          {d.mais && <Link to={href(d.aba, d.pagina + 1)} className="py-2 font-bold underline">Mais antigas</Link>}
        </nav>
      )}
      <Confirmar
        aberto={Boolean(alvo)}
        titulo={apagar ? "Apagar esta publicação?" : "Ocultar esta publicação?"}
        botao={apagar ? "Apagar publicação" : "Ocultar"}
        tom={apagar ? "perigo" : "primario"}
        texto={
          <div className="flex flex-col gap-3">
            <p>{apagar ? "O texto, as fotos, as curtidas e as respostas são apagados para sempre." : "Ela sai do Feed. Dá para reexibir depois."}</p>
            <label className="block">
              <span className="text-[0.8rem] font-bold text-ink">Motivo</span>
              <input value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={200} className="mt-1 h-11 w-full rounded-[10px] border border-line bg-surface px-3 text-base text-ink focus:border-ink-soft focus:outline-none" />
            </label>
          </div>
        }
        onConfirmar={() => {
          if (!alvo || !motivo.trim()) return;
          f.submit({ intent: alvo.tipo, id: alvo.id, motivo }, { method: "post" });
          setAlvo(null);
        }}
        onCancelar={() => setAlvo(null)}
      />
    </div>
  );
}
