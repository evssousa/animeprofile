// Painel das Mensagens (/admin/mensagens): denúncias (só o trecho denunciado) e as contas de teste, que veem o sistema enquanto ele está
// em "Para mim". Não existe tela para abrir a conversa de ninguém. docs/plano-mensagens.md.
import { useEffect, useState } from "react";
import { Link, useFetcher } from "react-router";
import type { Route } from "./+types/mensagens";
import { Abas, Aviso, Botao, Cabecalho, Cartao, Janela, Numero, Selo, Vazio } from "~/components/admin/ui";
import { adminMeta } from "~/lib/admin-meta";
import { ROTULO_MOTIVO_MENSAGEM } from "~/lib/mensagens";
import { log } from "~/server/admin/log.server";
import { requireAdmin } from "~/server/auth/viewer.server";
import { query } from "~/server/db.server";
import { decidir, filaDenuncias, numerosMensagens, verTrecho, type Decisao, type Denuncia, type Trecho } from "~/server/mensagens/moderacao.server";
import { contasDeTeste, gravarContasDeTeste, MAX_CONTAS_TESTE } from "~/server/mensagens/teste.server";

export const meta = () => adminMeta("Mensagens");

const ABAS = ["denunciadas", "resolvidas", "teste"] as const;

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const pedida = new URL(request.url).searchParams.get("aba");
  const aba = ABAS.find((a) => a === pedida) ?? "denunciadas";
  const numeros = await numerosMensagens();
  const fila = aba === "teste" ? [] : await filaDenuncias(aba === "denunciadas");
  const ids = aba === "teste" ? await contasDeTeste() : [];
  const contas = ids.length ? await query<{ id: string; username: string | null }>(`SELECT id, username FROM profiles WHERE id IN (${ids.map(() => "?").join(",")})`, ids) : [];
  return { aba, numeros, fila, contas, max: MAX_CONTAS_TESTE };
}

type Resp = { ok: boolean; erro?: string; trecho?: Trecho[] };

export async function action({ request }: Route.ActionArgs): Promise<Resp> {
  await requireAdmin(request);
  const f = await request.formData();
  const campo = (k: string) => String(f.get(k) ?? "");
  if (campo("intent") === "ver") {
    const trecho = await verTrecho(Number(campo("id")));
    return trecho ? { ok: true, trecho } : { ok: false, erro: "O trecho não está mais guardado." };
  }
  if (campo("intent") === "decidir") {
    const r = await decidir(Number(campo("id")), campo("decisao"), campo("motivo"));
    return r.ok ? { ok: true } : { ok: false, erro: r.erro };
  }
  const ids = await contasDeTeste();
  const tirar = campo("tirar");
  if (tirar) {
    await gravarContasDeTeste(ids.filter((i) => i !== tirar));
    await log(tirar, "mensagens_teste", { acao: "tirar" });
    return { ok: true };
  }
  const arroba = campo("arroba").trim().replace(/^@/, "").toLowerCase();
  const [conta] = await query<{ id: string }>("SELECT id FROM profiles WHERE username = ?", [arroba]);
  if (!conta) return { ok: false, erro: "Não achei essa conta. Confira o @." };
  if (!ids.includes(conta.id) && ids.length >= MAX_CONTAS_TESTE) return { ok: false, erro: `São no máximo ${MAX_CONTAS_TESTE} contas de teste.` };
  await gravarContasDeTeste([...ids, conta.id]);
  await log(conta.id, "mensagens_teste", { acao: "pôr" });
  return { ok: true };
}

const quando = (s: string) => new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(s));

const DECISOES: Record<Decisao, { botao: string; efeito: string }> = {
  descartar: { botao: "Descartar", efeito: "A denúncia é encerrada e nada muda para a conta." },
  impedir7: { botao: "Sem mensagens por 7 dias", efeito: "A conta continua no site, mas não manda mensagem por 7 dias." },
  impedir30: { botao: "Sem mensagens por 30 dias", efeito: "A conta continua no site, mas não manda mensagem por 30 dias." },
  suspender: { botao: "Suspender a conta", efeito: "A conta sai do ar e todas as sessões caem, até você reativar na ficha dela." },
};

function Cartaozinho({ d, onDecidir }: { d: Denuncia; onDecidir: (decisao: Decisao) => void }) {
  const f = useFetcher<typeof action>();
  const c = d.denunciado;
  return (
    <li className="rounded-2xl border border-line bg-surface p-3 shadow-card sm:p-4">
      <div className="flex flex-wrap items-center gap-2 text-[0.85rem]">
        <Selo tom={d.motivo === "menor" ? "erro" : "neutro"}>{ROTULO_MOTIVO_MENSAGEM[d.motivo] ?? d.motivo}</Selo>
        <span className="text-ink-soft">{quando(d.quando)}</span>
        {d.situacao !== "aberta" && <Selo>{d.situacao === "descartada" ? "Descartada" : "Resolvida"}{d.resolvidaEm ? ` em ${quando(d.resolvidaEm)}` : ""}</Selo>}
        {c.suspenso && <Selo tom="aviso">Conta suspensa</Selo>}
        {c.impedidoAte && <Selo tom="aviso">Sem mensagens até {quando(c.impedidoAte)}</Selo>}
      </div>
      <p className="mt-2 text-[0.95rem]">
        <b>{c.username ? `@${c.username}` : "Conta removida"}</b>: {c.total === 1 ? "primeira denúncia" : `${c.total} denúncias`}
        {d.quemDenunciou ? <> (esta, por @{d.quemDenunciou})</> : null}. <Link to={`/admin/users/${c.id}`} className="inline-block py-1.5 font-semibold underline">Ver conta</Link>
      </p>
      {d.nota && <p className="mt-1 text-[0.85rem] text-ink-soft [overflow-wrap:anywhere]">Explicação de quem denunciou: {d.nota}</p>}
      {f.data?.trecho ? (
        <ol className="mt-3 flex flex-col gap-1.5 rounded-xl bg-sunken p-3" aria-label="Trecho denunciado">
          {f.data.trecho.map((t, i) => (
            <li key={i} className={`rounded-lg px-2 py-1.5 text-[0.9rem] [overflow-wrap:anywhere] ${t.alvo ? "border border-brand bg-brand-soft" : ""}`}>
              <span className="text-[0.75rem] text-ink-soft">{t.denunciado ? "Conta denunciada" : "Quem denunciou"}, {quando(t.quando)}{t.alvo ? ", a mensagem denunciada" : ""}</span>
              <span className={`block whitespace-pre-line ${t.texto === null ? "text-ink-soft italic" : ""}`}>{t.texto ?? "Mensagem apagada"}</span>
            </li>
          ))}
        </ol>
      ) : (
        d.temTrecho && (
          <div className="mt-3">
            <Botao variante="fantasma" ocupado={f.state !== "idle"} onClick={() => f.submit({ intent: "ver", id: String(d.id) }, { method: "post" })}>Ver o trecho</Botao>
          </div>
        )
      )}
      {f.data && !f.data.ok && <div className="mt-3"><Aviso tom="erro">{f.data.erro}</Aviso></div>}
      {d.situacao === "aberta" && (
        <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
          {(Object.keys(DECISOES) as Decisao[]).map((k) => (
            <Botao key={k} variante={k === "suspender" ? "perigo" : "fantasma"} onClick={() => onDecidir(k)}>{DECISOES[k].botao}</Botao>
          ))}
        </div>
      )}
    </li>
  );
}

function Decidir({ alvo, onFechar }: { alvo: { id: number; decisao: Decisao }; onFechar: () => void }) {
  const f = useFetcher<typeof action>();
  const [motivo, setMotivo] = useState("");
  useEffect(() => {
    if (f.state === "idle" && f.data?.ok) onFechar();
  }, [f.state, f.data]);
  return (
    <Janela
      aberta
      titulo={DECISOES[alvo.decisao].botao}
      onFechar={onFechar}
      rodape={
        <div className="flex justify-end gap-2">
          <Botao onClick={onFechar}>Cancelar</Botao>
          <Botao variante={alvo.decisao === "suspender" ? "perigo" : "primario"} ocupado={f.state !== "idle"} disabled={!motivo.trim()} onClick={() => f.submit({ intent: "decidir", id: String(alvo.id), decisao: alvo.decisao, motivo }, { method: "post" })}>Confirmar</Botao>
        </div>
      }
    >
      <p className="text-ink-soft">{DECISOES[alvo.decisao].efeito}</p>
      <label className="mt-3 block font-bold">
        Motivo da decisão
        <textarea value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={500} rows={3} className="mt-1 w-full rounded-xl border border-line bg-surface p-3 text-base font-normal" />
      </label>
      <p className="mt-1 text-[0.82rem] text-ink-soft">Fica no registro da equipe. Não copie o texto das mensagens aqui.</p>
      {f.data && !f.data.ok && <div className="mt-3"><Aviso tom="erro">{f.data.erro}</Aviso></div>}
    </Janela>
  );
}

export default function AdminMensagens({ loaderData: d }: Route.ComponentProps) {
  const fetcher = useFetcher<typeof action>();
  const [alvo, setAlvo] = useState<{ id: number; decisao: Decisao } | null>(null);
  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-5">
      <Cabecalho titulo="Mensagens" desc="Você vê só o trecho que alguém denunciou, e cada abertura fica registrada." />
      <div className="grid grid-cols-3 gap-3">
        <Numero rotulo="Abertas" valor={d.numeros.abertas} />
        <Numero rotulo="Conversas em 7 dias" valor={d.numeros.ativas} />
        <Numero rotulo="Recusas em 7 dias" valor={d.numeros.recusados} />
      </div>
      <Abas
        ativo={d.aba}
        itens={[
          { id: "denunciadas", rotulo: "Denunciadas", href: "/admin/mensagens", n: d.numeros.abertas },
          { id: "resolvidas", rotulo: "Resolvidas", href: "/admin/mensagens?aba=resolvidas" },
          { id: "teste", rotulo: "Teste", href: "/admin/mensagens?aba=teste" },
        ]}
      />
      {d.aba !== "teste" && (
        d.fila.length === 0 ? (
          <Vazio titulo={d.aba === "denunciadas" ? "Nenhuma denúncia aberta" : "Nada resolvido ainda"} texto={d.aba === "denunciadas" ? "Quando alguém denunciar uma mensagem, ela aparece aqui." : "As denúncias encerradas ficam aqui."} />
        ) : (
          <ul className="flex flex-col gap-3">
            {d.fila.map((x) => <Cartaozinho key={x.id} d={x} onDecidir={(decisao) => setAlvo({ id: x.id, decisao })} />)}
          </ul>
        )
      )}
      {d.aba === "teste" && (
        <Cartao titulo={`Contas de teste (${d.contas.length} de ${d.max})`} dica="Elas só ganham as Mensagens, nunca o painel, e só conversam entre si e com a sua conta.">
          <ul className="mb-4 grid grid-cols-1 gap-2">
            {d.contas.map((c) => (
              <li key={c.id} className="flex min-h-11 items-center gap-3 rounded-xl bg-sunken px-3">
                <span className="min-w-0 flex-1 truncate font-semibold">@{c.username ?? "sem @"}</span>
                <fetcher.Form method="post">
                  <input type="hidden" name="tirar" value={c.id} />
                  <Botao type="submit">Tirar</Botao>
                </fetcher.Form>
              </li>
            ))}
            {d.contas.length === 0 && <li className="text-ink-soft">Nenhuma conta ainda.</li>}
          </ul>
          <fetcher.Form method="post" className="flex flex-wrap gap-2">
            <input name="arroba" required aria-label="@ da conta" placeholder="@ da conta" autoCapitalize="none" className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 text-base" />
            <Botao type="submit" variante="primario">Adicionar</Botao>
          </fetcher.Form>
          {fetcher.data && !fetcher.data.ok && <Aviso tom="erro">{fetcher.data.erro}</Aviso>}
        </Cartao>
      )}
      {alvo && <Decidir key={`${alvo.id}-${alvo.decisao}`} alvo={alvo} onFechar={() => setAlvo(null)} />}
    </div>
  );
}
