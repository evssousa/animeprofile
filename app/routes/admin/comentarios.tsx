// Moderação dos comentários das matérias (/admin/comentarios): Denunciados · Ocultos · Recentes, busca e as ações da equipe
// (ocultar, reexibir, apagar, descartar denúncias), todas no log. docs/plano-comentarios-materias.md, fatia 5.
import { useState } from "react";
import { Form, Link, useFetcher, useSearchParams } from "react-router";
import { ExternalLink, Heart, Search } from "lucide-react";
import type { Route } from "./+types/comentarios";
import { Abas, Aviso, Botao, Cabecalho, Confirmar, Numero, Selo, Vazio } from "~/components/admin/ui";
import { adminMeta } from "~/lib/admin-meta";
import { ROTULO_MOTIVO, type MotivoComentario } from "~/lib/comentarios-regras";
import { requireAdmin } from "~/server/auth/viewer.server";
import { apagarModeracao, descartarDenuncias, filaComentarios, numerosComentarios, ocultar, reexibir, type AbaComentarios, type LinhaModeracao } from "~/server/comentarios/moderacao.server";

export const meta = () => adminMeta("Comentários");

const ABAS: AbaComentarios[] = ["denunciados", "ocultos", "recentes"];

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const sp = new URL(request.url).searchParams;
  const numeros = await numerosComentarios();
  const pedida = sp.get("aba") as AbaComentarios | null;
  const aba: AbaComentarios = pedida && ABAS.includes(pedida) ? pedida : numeros.denunciados > 0 ? "denunciados" : "recentes";
  const q = (sp.get("q") ?? "").slice(0, 60);
  const pagina = Math.max(1, Number(sp.get("pagina")) || 1);
  const fila = await filaComentarios({ aba, busca: q, pagina });
  return { numeros, aba, q, pagina, ...fila };
}

type Resp = { ok: boolean; msg: string };

export async function action({ request }: Route.ActionArgs): Promise<Resp> {
  const viewer = await requireAdmin(request);
  const f = await request.formData();
  const intent = String(f.get("intent") ?? "");
  const id = String(f.get("id") ?? "");
  const motivo = String(f.get("motivo") ?? "");
  let r: { ok: true } | { ok: false; erro: string };
  switch (intent) {
    case "ocultar":
      r = await ocultar(id, motivo, viewer.id);
      break;
    case "reexibir":
      r = await reexibir(id, viewer.id);
      break;
    case "apagar":
      r = await apagarModeracao(id, motivo, viewer.id);
      break;
    case "descartar":
      r = await descartarDenuncias(id, viewer.id);
      break;
    default:
      return { ok: false, msg: "Ação desconhecida." };
  }
  return r.ok ? { ok: true, msg: "Feito." } : { ok: false, msg: r.erro };
}

const n = (v: number) => v.toLocaleString("pt-BR");
const quando = (s: string) => new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(s));

function Linha({ c, onAcao }: { c: LinhaModeracao; onAcao: (tipo: "ocultar" | "apagar", c: LinhaModeracao) => void }) {
  const f = useFetcher<Resp>();
  const ocupado = f.state !== "idle";
  const enviar = (intent: string) => f.submit({ intent, id: c.id }, { method: "post" });
  return (
    <li className="rounded-2xl border border-line bg-surface shadow-card p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-2 text-[0.85rem]">
        <b>{c.autor.nome}</b>
        {c.autor.username && <span className="text-ink-soft">@{c.autor.username}</span>}
        {c.autor.id && (
          <Link to={`/admin/users/${c.autor.id}`} className="py-1.5 font-semibold underline">
            Ver conta
          </Link>
        )}
        <span className="text-ink-soft">· {quando(c.criadoEm)}</span>
        {c.respostaDe && <Selo>Resposta</Selo>}
        {c.origem === "old" && <Selo>Site antigo</Selo>}
        {c.estado === "oculto" && <Selo tom="aviso">Oculto</Selo>}
        {c.denuncias.length > 0 && (
          <Selo tom="erro">
            {c.denuncias.length} {c.denuncias.length === 1 ? "denúncia" : "denúncias"}
          </Selo>
        )}
      </div>
      <p className="mt-2 text-[0.95rem] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]">{c.texto}</p>
      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8rem] text-ink-soft">
        <a href={c.materia.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold hover:underline">
          <ExternalLink className="size-3.5" aria-hidden /> {c.materia.titulo}
        </a>
        {c.materia.paga && <Selo>Publicidade</Selo>}
        {c.curtidas > 0 && (
          <span className="inline-flex items-center gap-1">
            <Heart className="size-3.5" aria-hidden /> {n(c.curtidas)}
          </span>
        )}
      </p>
      {c.estado === "oculto" && c.motivoOculto && (
        <p className="mt-2 text-[0.82rem] text-warn">
          Motivo: {c.motivoOculto}
          {c.ocultoPor === "denuncias" && " (automático)"}
        </p>
      )}
      {c.denuncias.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1 rounded-lg bg-brand-soft p-3 text-[0.82rem]" aria-label="Denúncias abertas">
          {c.denuncias.map((d, i) => (
            <li key={i}>
              <b>{ROTULO_MOTIVO[d.motivo as MotivoComentario] ?? d.motivo}</b>
              {d.nota ? `: ${d.nota}` : ""} <span className="text-ink-soft">· {quando(d.quando)}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {c.estado === "oculto" ? (
          <Botao variante="fantasma" ocupado={ocupado} onClick={() => enviar("reexibir")}>
            Reexibir
          </Botao>
        ) : (
          <Botao variante="fantasma" disabled={ocupado} onClick={() => onAcao("ocultar", c)}>
            Ocultar
          </Botao>
        )}
        {c.denuncias.length > 0 && (
          <Botao variante="fantasma" ocupado={ocupado} onClick={() => enviar("descartar")}>
            Descartar denúncias
          </Botao>
        )}
        <Botao variante="perigo" disabled={ocupado} onClick={() => onAcao("apagar", c)}>
          Apagar
        </Botao>
      </div>
      {f.data && !f.data.ok && (
        <div className="mt-3">
          <Aviso tom="erro">{f.data.msg}</Aviso>
        </div>
      )}
    </li>
  );
}

export default function AdminComentarios({ loaderData: d }: Route.ComponentProps) {
  const [sp] = useSearchParams();
  const [alvo, setAlvo] = useState<{ tipo: "ocultar" | "apagar"; c: LinhaModeracao } | null>(null);
  const [motivo, setMotivo] = useState("");
  const f = useFetcher<Resp>();
  const href = (aba: string, pagina = 1) => {
    const x = new URLSearchParams(sp);
    x.set("aba", aba);
    if (pagina > 1) x.set("pagina", String(pagina));
    else x.delete("pagina");
    return `/admin/comentarios?${x.toString()}`;
  };
  const TEXTOS = {
    ocultar: { titulo: "Ocultar este comentário?", botao: "Ocultar", tom: "primario" as const, texto: "Ele sai da matéria (as respostas ficam). Dá para reexibir depois." },
    apagar: { titulo: "Apagar este comentário?", botao: "Apagar comentário", tom: "perigo" as const, texto: "O texto e as curtidas são apagados para sempre. O motivo fica no histórico da equipe." },
  };
  return (
    <div className="flex flex-col gap-6">
      <Cabecalho titulo="Comentários" desc="Ocultar é reversível; apagar não. Quem está logado vê a mudança na hora; visitantes em até uns 3 minutos." />
      <section aria-label="Números" className="grid grid-cols-3 gap-3">
        <Numero rotulo="Denunciados" valor={n(d.numeros.denunciados)} />
        <Numero rotulo="Ocultos" valor={n(d.numeros.ocultos)} />
        <Numero rotulo="Nas últimas 24 h" valor={n(d.numeros.hoje)} />
      </section>
      <Abas
        ativo={d.aba}
        itens={[
          { id: "denunciados", rotulo: "Denunciados", href: href("denunciados"), n: d.numeros.denunciados },
          { id: "ocultos", rotulo: "Ocultos", href: href("ocultos"), n: d.numeros.ocultos },
          { id: "recentes", rotulo: "Recentes", href: href("recentes") },
        ]}
      />
      <Form method="get" role="search" className="flex flex-wrap items-center gap-3">
        <input type="hidden" name="aba" value={d.aba} />
        <label className="relative w-full sm:w-72">
          <span className="sr-only">Buscar por texto ou @</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
          <input type="search" name="q" defaultValue={d.q} placeholder="Texto ou @autor" className="h-11 w-full rounded-[10px] border border-line bg-surface pr-4 pl-10 focus:border-ink-soft focus:outline-none" />
        </label>
        <Botao type="submit">Filtrar</Botao>
      </Form>
      {f.data && !f.data.ok && <Aviso tom="erro">{f.data.msg}</Aviso>}
      {d.linhas.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface shadow-card">
          <Vazio titulo="Nada por aqui" texto={d.q ? `Nenhum comentário para “${d.q}” nesta aba.` : "Nenhum comentário nesta aba."} />
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {d.linhas.map((c) => (
            <Linha key={c.id} c={c} onAcao={(tipo, x) => { setMotivo(""); setAlvo({ tipo, c: x }); }} />
          ))}
        </ul>
      )}
      {(d.pagina > 1 || d.temMais) && (
        <nav className="flex items-center justify-between text-[0.9rem]" aria-label="Páginas">
          {d.pagina > 1 ? <Link to={href(d.aba, d.pagina - 1)} className="font-bold underline">← Mais novos</Link> : <span />}
          {d.temMais && <Link to={href(d.aba, d.pagina + 1)} className="font-bold underline">Mais antigos →</Link>}
        </nav>
      )}
      <Confirmar
        aberto={Boolean(alvo)}
        titulo={alvo ? TEXTOS[alvo.tipo].titulo : ""}
        botao={alvo ? TEXTOS[alvo.tipo].botao : ""}
        tom={alvo ? TEXTOS[alvo.tipo].tom : "perigo"}
        texto={
          <div className="flex flex-col gap-3">
            <p>{alvo ? TEXTOS[alvo.tipo].texto : ""}</p>
            <label className="block">
              <span className="text-[0.8rem] font-bold text-ink">Motivo</span>
              <input value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={200} className="mt-1 h-11 w-full rounded-[10px] border border-line bg-surface px-3 text-base text-ink focus:border-ink-soft focus:outline-none sm:text-[0.9rem]" />
            </label>
          </div>
        }
        onConfirmar={() => {
          if (!alvo || !motivo.trim()) return;
          f.submit({ intent: alvo.tipo, id: alvo.c.id, motivo }, { method: "post" });
          setAlvo(null);
        }}
        onCancelar={() => setAlvo(null)}
      />
    </div>
  );
}
