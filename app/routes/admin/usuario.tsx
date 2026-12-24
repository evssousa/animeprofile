// Ficha de um usuário (/admin/users/:id), só leitura (docs/plano-contas-fase2.md, entrega 3). Cartões de Economia,
// Coleção e Cosméticos entram quando as etapas forem importadas (entregas 4 e 5); cartão sem dado não aparece.
import { data, Link } from "react-router";
import { Album, ArrowLeft, Award, Coins, Gift, MessageSquare, Sparkles, UserRound, Users } from "lucide-react";
import type { Route } from "./+types/usuario";
import { Cartao, Numero, Selo } from "~/components/admin/ui";
import { Avatar, entraCom } from "~/components/admin/usuario-ui";
import { adminMeta } from "~/lib/admin-meta";
import { ficha } from "~/server/admin/usuarios.server";
import { requireAdmin } from "~/server/auth/viewer.server";
import { CartaoAcesso } from "~/components/admin/CartaoAcesso";
import { acessoDaConta, definirAutor, encerrarSessoesDaConta, enviarLinkDaConta, liberar, reativar, suspender } from "~/server/admin/contas-admin.server";
import { CartaoMundo, type DadosCartaoMundo } from "~/components/admin/CartaoMundo";
import { itensParaDar } from "~/server/mundo/catalogo.server";
import { darItem, resumoMundo, tirarItem } from "~/server/mundo/usuario.server";

export const meta = () => adminMeta("Usuário");

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireAdmin(request);
  if (!/^[0-9a-f-]{36}$/.test(params.id)) throw data("Não encontrado", { status: 404 });
  const f = await ficha(params.id);
  if (!f) throw data("Não encontrado", { status: 404 });
  const voltar = new URL(request.url).searchParams.get("voltar") ?? "";
  // mundo otaku: falhar aqui não derruba a ficha
  let mundo: { m: DadosCartaoMundo; paraDar: { id: number; name: string; kind: "movel" | "vestivel" }[] } | null = null;
  try {
    const [m, paraDar] = await Promise.all([resumoMundo(params.id), itensParaDar()]);
    mundo = { m, paraDar: paraDar.map((i) => ({ id: i.id, name: i.name, kind: i.kind })) };
  } catch (e) {
    console.error(`[mundo] resumo da ficha falhou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
  }
  const acesso = await acessoDaConta(params.id);
  return { f, voltar: /^[\w=&%.+-]*$/.test(voltar) ? voltar : "", mundo, acesso };
}

/** Dar e tirar itens do mundo otaku (o usuário vem só da URL). */
export async function action({ request, params }: Route.ActionArgs) {
  await requireAdmin(request);
  if (!/^[0-9a-f-]{36}$/.test(params.id)) throw data("Não encontrado", { status: 404 });
  const f = await request.formData();
  const intent = String(f.get("intent") ?? "");
  try {
    if (intent === "liberar" || intent === "tirar-lista") {
      const ok = await liberar(params.id, intent === "liberar");
      return ok ? { ok: true, msg: intent === "liberar" ? "Conta liberada para entrar." : "Conta fora da lista." } : { ok: false, msg: "Conta não encontrada." };
    }
    if (intent === "dar-autor" || intent === "tirar-autor") {
      await definirAutor(params.id, intent === "dar-autor");
      return { ok: true, msg: intent === "dar-autor" ? "Agora é autor: o menu “Criar publicação” aparece para esta conta." : "Não é mais autor. As matérias publicadas continuam no site." };
    }
    if (intent === "link-senha") {
      const r = await enviarLinkDaConta(params.id);
      return r.ok ? { ok: true, msg: `Link enviado para ${r.para}.` } : { ok: false, msg: r.erro ?? "Não enviou." };
    }
    if (intent === "encerrar-sessoes") return { ok: true, msg: `${await encerrarSessoesDaConta(params.id)} sessão(ões) encerrada(s).` };
    if (intent === "suspender") {
      await suspender(params.id, Number(f.get("dias")) || null, String(f.get("motivo") ?? ""));
      return { ok: true, msg: "Conta suspensa e sessões encerradas." };
    }
    if (intent === "reativar") {
      await reativar(params.id);
      return { ok: true, msg: "Conta reativada." };
    }
  } catch (e) {
    console.error(`[acesso] ${intent} falhou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { ok: false, msg: "Não deu para concluir agora. Tente de novo." };
  }
  const item = Number(f.get("item"));
  if (!Number.isInteger(item) || item <= 0) return { ok: false, msg: "Escolha um item." };
  try {
    if (intent === "dar-item") {
      const qtd = Math.min(20, Math.max(1, Math.floor(Number(f.get("qtd")) || 1)));
      const r = await darItem(params.id, item, qtd);
      if (r.ok) console.log(`[mundo] admin deu ${qtd}× item ${item} a ${params.id}`);
      return r.ok ? { ok: true, msg: qtd === 1 ? "Item dado." : `${qtd} cópias dadas.` } : { ok: false, msg: r.erro };
    }
    if (intent === "tirar-item") return (await tirarItem(params.id, item)) ? { ok: true, msg: "Tirada 1 cópia." } : { ok: false, msg: "Esse item não está no inventário." };
    return { ok: false, msg: "Ação desconhecida." };
  } catch (e) {
    console.error(`[mundo] ${intent} falhou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { ok: false, msg: "Não deu para concluir agora. Tente de novo." };
  }
}

const fmt = new Intl.NumberFormat("pt-BR");
const dataBR = (s: string) => new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date(s.length === 10 ? `${s}T12:00:00Z` : `${s.replace(" ", "T")}Z`));
const PAPEL: Record<string, string> = { admin: "Admin", moderator: "Moderador", author: "Autor" };

function Par({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-1.5 text-[0.9rem]">
      <dt className="shrink-0 text-ink-soft">{rotulo}</dt>
      <dd className="min-w-0 text-right [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

export default function Usuario({ loaderData }: Route.ComponentProps) {
  const { f, voltar, mundo, acesso } = loaderData;
  const { conta, perfil } = f;
  const nome = perfil?.display_name || perfil?.username || conta.email;
  const legado = Object.entries(perfil?.legado ?? {});
  const premiumAtivo = !!f.economia?.premium_until && new Date(`${f.economia.premium_until.replace(" ", "T")}Z`).getTime() > Date.now();
  return (
    <div className="space-y-5">
      <Link to={`/admin/users${voltar ? `?${voltar}` : ""}`} className="inline-flex min-h-8 items-center gap-1.5 text-[0.9rem] font-semibold text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> Voltar aos usuários
      </Link>

      <Cartao>
        <div className="flex items-start gap-4">
          <Avatar url={perfil?.avatar_url ?? null} nome={nome} tamanho={64} />
          <div className="min-w-0">
            <h1 className="flex flex-wrap items-center gap-2 text-[1.4rem] leading-tight font-display font-bold">
              <span className="[overflow-wrap:anywhere]">{nome}</span>
              {conta.papeis.map((p) => (
                <Selo key={p} tom="info">{PAPEL[p] ?? p}</Selo>
              ))}
              {conta.status === "suspenso" && <Selo tom="erro">Suspenso no antigo</Selo>}
              {!conta.confirmado && <Selo tom="aviso">Não confirmado</Selo>}
            </h1>
            <p className="mt-0.5 text-[0.9rem] [overflow-wrap:anywhere]">
              {perfil?.username ? `@${perfil.username} · ` : ""}
              {conta.email}
            </p>
            <p className="mt-1 text-[0.8rem] text-ink-soft">
              {conta.origin === "novo" ? "Cadastro no site em" : "Importada do site antigo · cadastro em"} {dataBR(conta.created_at)}
              {conta.origin === "novo" ? "" : conta.old_last_sign_in_at ? ` · último acesso no antigo ${dataBR(conta.old_last_sign_in_at)}` : " · nunca entrou no antigo"}
              {conta.imported_at ? ` · importado em ${dataBR(conta.imported_at)}` : ""}
            </p>
          </div>
        </div>
      </Cartao>

      {f.economia && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <Numero rotulo="Nível" valor={fmt.format(f.economia.level)} sub={`${fmt.format(f.economia.xp)} XP`} />
          <Numero rotulo="AP Coins" valor={fmt.format(f.economia.ap_coins)} />
          <Numero rotulo="Rubis" valor={fmt.format(f.economia.rubis)} />
          <Numero rotulo="Sequência" valor={fmt.format(f.economia.streak_days)} sub={`recorde ${fmt.format(f.economia.max_streak_days)}`} />
          <Numero
            rotulo="Premium"
            valor={premiumAtivo ? "Ativo" : "Não"}
            sub={f.economia.premium_until ? `${premiumAtivo ? "até" : "venceu em"} ${dataBR(f.economia.premium_until)}` : undefined}
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          {acesso && <CartaoAcesso acesso={acesso} />}
          <Cartao titulo="Conta" icone={UserRound}>
            <dl className="divide-y divide-line">
              <Par rotulo="Entra com">{entraCom(conta)}</Par>
              <Par rotulo="E-mail confirmado">{conta.confirmado ? "sim" : "não"}</Par>
              <Par rotulo="Status">{conta.status === "suspenso" ? `suspenso${conta.suspended_until ? ` até ${dataBR(conta.suspended_until)}` : ""}` : conta.status}</Par>
              <Par rotulo="Papéis">{conta.papeis.length ? conta.papeis.map((p) => PAPEL[p] ?? p).join(", ") : "usuário"}</Par>
              <Par rotulo="ID">
                <span className="font-mono text-[0.8rem]">{conta.id}</span>
              </Par>
            </dl>
          </Cartao>

          {perfil && (
            <Cartao titulo="Perfil" icone={Users}>
              {perfil.cover_url && <img src={perfil.cover_url} alt="Capa do perfil" loading="lazy" className="mb-3 aspect-[4/1] w-full rounded-xl object-cover" />}
              <dl className="divide-y divide-line">
                <Par rotulo="Seguidores">{fmt.format(f.social.seguidores)}</Par>
                <Par rotulo="Seguindo">{fmt.format(f.social.seguindo)}</Par>
                {perfil.bio && <Par rotulo="Bio">{perfil.bio}</Par>}
                {perfil.birthdate && <Par rotulo="Aniversário">{dataBR(perfil.birthdate)}</Par>}
                {perfil.location && <Par rotulo="Local">{perfil.location}</Par>}
                {perfil.gender && <Par rotulo="Gênero">{perfil.gender}</Par>}
                {perfil.ban_reason && <Par rotulo="Motivo da suspensão">{perfil.ban_reason}</Par>}
              </dl>
              {perfil.personal_bio && (
                <details className="mt-2 text-[0.9rem]">
                  <summary className="cursor-pointer font-semibold">Sobre mim</summary>
                  <p className="mt-1 whitespace-pre-line text-ink-soft">{perfil.personal_bio}</p>
                </details>
              )}
              {legado.length > 0 && (
                <details className="mt-2 text-[0.9rem]">
                  <summary className="cursor-pointer font-semibold">Dados extras do site antigo</summary>
                  <dl className="mt-1 divide-y divide-line">
                    {legado.map(([k, v]) => (
                      <Par key={k} rotulo={k}>{typeof v === "object" ? JSON.stringify(v) : String(v)}</Par>
                    ))}
                  </dl>
                </details>
              )}
            </Cartao>
          )}
        </div>

        <div className="space-y-5">
          {f.economia && (
            <Cartao titulo="Economia" icone={Coins}>
              <dl className="divide-y divide-line">
                <Par rotulo="AP Coins ganhos no total">{fmt.format(f.economia.total_coins_earned)}</Par>
                <Par rotulo="Rubis gastos no total">{fmt.format(f.economia.total_rubis_spent)}</Par>
                <Par rotulo="Salva-sequência">{fmt.format(f.economia.streak_saves)}</Par>
                <Par rotulo="Check-ins">{fmt.format(f.economia.check_ins)}</Par>
                <Par rotulo="Compras de Rubis">
                  {fmt.format(f.economia.compras.n)}
                  {f.economia.compras.centavos > 0 && ` · ${(f.economia.compras.centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} pagos`}
                </Par>
                {f.economia.premium_plan && <Par rotulo="Plano Premium">{f.economia.premium_plan}</Par>}
              </dl>
              {f.economia.movimentos.length > 0 && (
                <details className="mt-2 text-[0.9rem]" open>
                  <summary className="cursor-pointer font-semibold">Extrato (movimentos do novo site)</summary>
                  <ul className="mt-1 divide-y divide-line">
                    {f.economia.movimentos.map((e, i) => (
                      <li key={i} className="flex justify-between gap-3 py-1.5">
                        <span className="min-w-0 [overflow-wrap:anywhere]">
                          <span className={e.delta >= 0 ? "font-semibold text-ok" : "font-semibold text-brand dark:text-glow"}>
                            {e.delta >= 0 ? "+" : ""}
                            {fmt.format(e.delta)} {{ ap: "AP Coins", rubi: "Rubis", xp: "XP", save: "saves" }[e.moeda] ?? e.moeda}
                          </span>{" "}
                          <span className="text-ink-soft">{e.source}</span>
                        </span>
                        <span className="shrink-0 text-ink-soft tabular-nums">{dataBR(e.created_at)}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              {f.economia.extrato.length > 0 && (
                <details className="mt-2 text-[0.9rem]">
                  <summary className="cursor-pointer font-semibold">Últimos lançamentos de XP e Rubis</summary>
                  <ul className="mt-1 divide-y divide-line">
                    {f.economia.extrato.map((e, i) => (
                      <li key={i} className="flex justify-between gap-3 py-1.5">
                        <span className="min-w-0 [overflow-wrap:anywhere]">
                          <span className={e.delta >= 0 ? "font-semibold text-ok" : "font-semibold text-brand dark:text-glow"}>
                            {e.delta >= 0 ? "+" : ""}
                            {fmt.format(e.delta)} {e.tipo === "xp" ? "XP" : "Rubis"}
                          </span>{" "}
                          <span className="text-ink-soft">{e.source}</span>
                        </span>
                        <span className="shrink-0 text-ink-soft tabular-nums">{dataBR(e.created_at)}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </Cartao>
          )}
          {f.colecao && (
            <Cartao titulo="Coleção" icone={Album} dica={`${fmt.format(f.colecao.distintas)} figurinhas diferentes · ${fmt.format(f.colecao.total)} no total · ${fmt.format(f.colecao.desejos)} na lista de desejos`}>
              {f.colecao.albuns.length ? (
                <ul className="space-y-2">
                  {f.colecao.albuns.map((a) => (
                    <li key={a.nome} className="text-[0.85rem]">
                      <div className="flex justify-between gap-3">
                        <span className="min-w-0 truncate">
                          {a.nome} {a.completo && <Selo tom="ok">Completo</Selo>}
                        </span>
                        <span className="shrink-0 text-ink-soft tabular-nums">
                          {fmt.format(a.tem)} de {fmt.format(a.total)}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-sunken">
                        <div className="h-full rounded-full bg-brand" style={{ width: `${a.total ? Math.min(100, Math.round((a.tem / a.total) * 100)) : 0}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[0.9rem] text-ink-soft">Nenhuma figurinha.</p>
              )}
            </Cartao>
          )}
          {f.colecao && (f.colecao.molduras.length > 0 || f.colecao.cores.length > 0 || f.colecao.nicks.length > 0 || f.colecao.emblemas.length > 0 || f.colecao.personalizados.length > 0) && (
            <Cartao titulo="Cosméticos" icone={Sparkles}>
              {(
                [
                  ["Molduras", f.colecao.molduras.map((m) => ({ k: m.id, nome: m.nome, emUso: m.emUso, img: null as string | null }))],
                  ["Cores do nome", f.colecao.cores.map((c) => ({ k: c.id, nome: c.id, emUso: c.emUso, img: null }))],
                  ["Emblemas de nick", f.colecao.nicks.map((c) => ({ k: c.id, nome: c.id, emUso: c.emUso, img: null }))],
                  ["Emblemas", f.colecao.emblemas.map((e) => ({ k: e.id, nome: e.nome, emUso: e.emUso, img: e.imagem }))],
                  ["Personalização da Loja", f.colecao.personalizados.map((p) => ({ k: `${p.tipo}:${p.nome}`, nome: `${p.tipo} · ${p.nome} · ${p.pago} AP`, emUso: false, img: null }))],
                ] as const
              )
                .filter(([, itens]) => itens.length)
                .map(([rotulo, itens]) => (
                  <div key={rotulo} className="mt-2 first:mt-0">
                    <p className="text-[0.7rem] font-bold tracking-[0.08em] text-ink-soft uppercase">{rotulo}</p>
                    <ul className="mt-1 flex flex-wrap gap-1.5">
                      {itens.map((i) => (
                        <li key={i.k} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line px-2.5 text-[0.8rem]">
                          {i.img && <img src={i.img} alt="" width={18} height={18} className="size-[18px] object-contain" loading="lazy" />}
                          <span className="[overflow-wrap:anywhere]">{i.nome}</span>
                          {i.emUso && <Selo tom="ok">Em uso</Selo>}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
            </Cartao>
          )}
          {f.colecao && (
            <Cartao titulo="Conquistas e missões" icone={Award}>
              <dl className="divide-y divide-line">
                <Par rotulo="Conquistas">{fmt.format(f.colecao.conquistas)}</Par>
                <Par rotulo="Missões concluídas">{fmt.format(f.colecao.missoes_concluidas)}</Par>
                <Par rotulo="Vitórias no ranking semanal">{fmt.format(f.colecao.vitorias_ranking)}</Par>
              </dl>
            </Cartao>
          )}
          {mundo && <CartaoMundo userId={conta.id} nome={nome} m={mundo.m} paraDar={mundo.paraDar} />}
          <Cartao titulo="Atividade" icone={MessageSquare} dica="Conteúdo que já está no site novo.">
            <dl className="divide-y divide-line">
              <Par rotulo="Comentários nas matérias">{fmt.format(f.atividade.comentarios)}</Par>
              <Par rotulo="Posts no blog">{fmt.format(f.atividade.posts_blog)}</Par>
              <Par rotulo="Comentários no blog">{fmt.format(f.atividade.comentarios_blog)}</Par>
              <Par rotulo="Matérias salvas">{fmt.format(f.atividade.salvos)}</Par>
              <Par rotulo="Animes favoritos">{fmt.format(f.atividade.animes_favoritos)}</Par>
              <Par rotulo="Resenhas de anime">{fmt.format(f.atividade.resenhas)}</Par>
              <Par rotulo="Mensagens no chat">{`${fmt.format(f.atividade.mensagens)} em ${fmt.format(f.atividade.grupos)} conversa(s)`}</Par>
              <Par rotulo="Notificações não lidas">{fmt.format(f.atividade.notificacoes_nao_lidas)}</Par>
            </dl>
          </Cartao>

          {f.bonificacoes.length > 0 && (
            <Cartao titulo="Histórico do painel antigo" icone={Gift} dica="Bonificações dadas pela equipe.">
              <ul className="divide-y divide-line text-[0.9rem]">
                {f.bonificacoes.map((b, i) => (
                  <li key={i} className="flex justify-between gap-3 py-1.5">
                    <span className="min-w-0 [overflow-wrap:anywhere]">
                      {b.kind}
                      {b.amount !== null ? ` · ${fmt.format(b.amount)}` : ""}
                      {b.reason ? <span className="text-ink-soft"> · {b.reason}</span> : null}
                    </span>
                    <span className="shrink-0 text-ink-soft tabular-nums">{dataBR(b.created_at)}</span>
                  </li>
                ))}
              </ul>
            </Cartao>
          )}
        </div>
      </div>
    </div>
  );
}
