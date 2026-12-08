// Sistemas (/admin/sistemas): cada parte do site tem 2 interruptores, "Para mim" (só o admin vê, com selo Prévia) e
// "Para todos". A chave do login (Fechado · Só a lista · Todos) segue em Usuários. docs/plano-sistemas-interruptores.md.
import { Link, useActionData } from "react-router";
import { History, Users } from "lucide-react";
import { z } from "zod";
import type { Route } from "./+types/sistemas";
import { Aviso, Cabecalho, Cartao, Tabela, Vazio } from "~/components/admin/ui";
import { LinhaSistema } from "~/components/admin/LinhaSistema";
import { adminMeta } from "~/lib/admin-meta";
import { GRUPOS_SISTEMA, SISTEMAS, SISTEMA_IDS, avisosDependencia, sistemaPorId } from "~/lib/sistemas";
import { resumoAbertura } from "~/server/admin/contas-admin.server";
import { requireAdmin } from "~/server/auth/viewer.server";
import { gravarSistema, historicoSistemas, lerSistemas, mudancas } from "~/server/sistemas/sistemas.server";

export const meta = () => adminMeta("Sistemas");

const Mudar = z.object({ intent: z.literal("mudar"), id: z.enum(SISTEMA_IDS), campo: z.enum(["admin", "todos"]), valor: z.enum(["0", "1"]) });

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const [estados, quando, historico, resumo] = await Promise.all([lerSistemas(), mudancas().catch(() => ({}) as Awaited<ReturnType<typeof mudancas>>), historicoSistemas(20).catch(() => []), resumoAbertura().catch(() => null)]);
  return { estados, quando, historico, login: resumo?.modo ?? "fechado", liberados: resumo?.liberados ?? 0 };
}

export async function action({ request }: Route.ActionArgs) {
  await requireAdmin(request);
  const p = Mudar.safeParse(Object.fromEntries(await request.formData()));
  if (!p.success) return { ok: false, msg: "Pedido inválido." };
  try {
    await gravarSistema(p.data.id, p.data.campo, p.data.valor === "1");
    return { ok: true, msg: "Salvo." };
  } catch (e) {
    const msg = (e as Error).message;
    return { ok: false, msg: msg === "Desligue para todos primeiro." ? msg : "Não deu para salvar. Tente de novo." };
  }
}

const MODO: Record<string, string> = { fechado: "Fechado", lista: "Só a lista", todos: "Todos" };
const dh = (iso: string) => new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(iso));

export default function Sistemas({ loaderData: d }: Route.ComponentProps) {
  const acao = useActionData<typeof action>();
  const avisos = avisosDependencia(d.estados);
  const n = { ar: 0, voce: 0, off: 0 };
  // Os recursos de personalização (grupo próprio, ~21 linhas) ficam fora dos números do topo: têm o resumo no próprio grupo.
  for (const id of SISTEMA_IDS) {
    if (sistemaPorId(id).grupo === "Personalização") continue;
    const e = d.estados[id];
    if (e.todos) n.ar++;
    else if (e.admin) n.voce++;
    else n.off++;
  }
  const pers = SISTEMAS.filter((s) => s.grupo === "Personalização");
  const persTodos = pers.filter((s) => d.estados[s.id].todos).length;
  const persVoce = pers.filter((s) => !d.estados[s.id].todos && d.estados[s.id].admin).length;
  return (
    <div className="space-y-5">
      <Cabecalho titulo="Sistemas" desc="Ligue cada parte do site primeiro só para você, para ver enquanto desenvolve, e depois para todos." />
      {acao && !acao.ok && <Aviso tom="erro">{acao.msg}</Aviso>}

      <section className="rounded-[14px] bg-night p-5 text-night-ink">
        <div className="grid grid-cols-3 gap-3">
          {[
            ["No ar", n.ar],
            ["Só você", n.voce],
            ["Desligados", n.off],
          ].map(([r, v]) => (
            <div key={r}>
              <div className="text-[2rem] leading-none font-extrabold tabular-nums">{v}</div>
              <div className="mt-1 text-[0.7rem] tracking-[0.08em] text-night-ink/70 uppercase">{r}</div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[0.9rem] text-night-ink/80">
          Login dos usuários: <strong>{MODO[d.login] ?? d.login}</strong> · {d.liberados} liberado{d.liberados === 1 ? "" : "s"}
        </p>
        <Link to="/admin/users" className="mt-3 inline-flex h-11 items-center gap-2 rounded-full border border-white/25 px-4 text-[0.9rem] font-bold hover:bg-white/10">
          <Users className="size-4" aria-hidden /> Mudar em Usuários
        </Link>
        <p className="mt-3 text-[0.8rem] text-night-ink/70">Para mim: só você vê, com o selo Prévia. Para todos: visitantes e contas. A mudança chega aos visitantes em até 3 minutos (cache).</p>
      </section>

      {GRUPOS_SISTEMA.map((g) => {
        const linhas = SISTEMAS.filter((s) => s.grupo === g).map((s) => (
          <LinhaSistema key={s.id} sistema={s} estado={d.estados[s.id]} mudou={d.quando[s.id]} avisos={avisos[s.id] ?? []} login={d.login} />
        ));
        if (g !== "Personalização") return (
          <Cartao key={g} titulo={g}>
            <div className="divide-y divide-line">{linhas}</div>
          </Cartao>
        );
        return (
          <Cartao key={g} titulo={g}>
            <details open>
              <summary className="cursor-pointer text-[0.85rem] text-ink-soft">
                {persTodos} de {pers.length} para todos · {persVoce} só para você. Cada recurso liga e desliga sozinho; desligar só esconde, nada é apagado.
              </summary>
              <div className="mt-2 divide-y divide-line">{linhas}</div>
            </details>
          </Cartao>
        );
      })}

      <Cartao titulo="Últimas mudanças" icone={History}>
        <Tabela
          colunas={[{ rotulo: "Quando" }, { rotulo: "Sistema" }, { rotulo: "Mudança" }]}
          linhas={d.historico.map((h) => [dh(h.quando), sistemaPorId(h.id).nome, `${h.campo === "admin" ? "Para mim" : "Para todos"}: ${h.de ? "ligado" : "desligado"} → ${h.para ? "ligado" : "desligado"}`])}
          vazio={<Vazio icone={History} titulo="Nenhuma mudança ainda" />}
        />
      </Cartao>
    </div>
  );
}
