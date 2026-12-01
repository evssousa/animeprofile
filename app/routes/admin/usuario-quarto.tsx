// Prévia "ver como" do quarto de um usuário (/admin/users/:id/quarto): a mesma tela "Meu quarto" que ele vai usar, gravando
// de verdade no quarto dele, com as regras de posse. O usuário vem só da URL; o quarto é achado pelo user_id.
// docs/plano-quarto-otaku.md, entrega 5, passo 73.
import { data, redirect } from "react-router";
import type { Route } from "./+types/usuario-quarto";
import { FaixaPrevia } from "~/components/admin/FaixaPrevia";
import { QuartoDoUsuario } from "~/components/mundo/usuario/QuartoDoUsuario";
import { adminMeta } from "~/lib/admin-meta";
import { requireAdmin } from "~/server/auth/viewer.server";
import { obterBonecoDoUsuario } from "~/server/mundo/avatares.server";
import { dadosDoQuartoUsuario } from "~/server/mundo/editor-lugar.server";
import { criarQuartoDoUsuario, obterQuartoDoUsuario, opcoesIniciais, salvarQuartoDoUsuario, usuarioParaPrevia } from "~/server/mundo/usuario.server";

export const meta = ({ loaderData: d }: Route.MetaArgs) => adminMeta(d ? `Quarto de ${d.alvo.nome} · prévia` : "Prévia do quarto");

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireAdmin(request);
  const alvo = await usuarioParaPrevia(params.id);
  if (!alvo) throw data("Usuário não encontrado", { status: 404 });
  let quarto = await obterQuartoDoUsuario(alvo.id);
  const opcoes = quarto ? [] : await opcoesIniciais();
  if (!quarto && !opcoes.length) {
    await criarQuartoDoUsuario(alvo.id, null);
    quarto = await obterQuartoDoUsuario(alvo.id);
  }
  const boneco = await obterBonecoDoUsuario(alvo.id);
  return {
    alvo,
    dados: quarto ? await dadosDoQuartoUsuario(alvo.id, quarto) : null,
    opcoes: opcoes.map((o) => ({ id: o.id, name: o.name, description: o.description, thumbUrl: o.thumbUrl })),
    bonecoPadrao: boneco.version === 0,
  };
}

type Resp = { ok: boolean; msg: string; version?: number; conflito?: boolean };

export async function action({ request, params }: Route.ActionArgs): Promise<Resp | Response> {
  await requireAdmin(request);
  const alvo = await usuarioParaPrevia(params.id);
  if (!alvo) throw data("Usuário não encontrado", { status: 404 });
  const f = await request.formData();
  const intent = String(f.get("intent") ?? "");
  try {
    if (intent === "criar") {
      const m = String(f.get("modelo") ?? "");
      const r = await criarQuartoDoUsuario(alvo.id, m ? Number(m) : null);
      if (!r.ok) return { ok: false, msg: r.erro };
      console.log(`[mundo] admin criou o quarto de ${alvo.id}`);
      return redirect(`/admin/users/${alvo.id}/quarto`);
    }
    if (intent === "salvar") {
      // o id do lugar vindo do formulário (se vier) é ignorado: o quarto é o do usuário da URL
      const r = await salvarQuartoDoUsuario(alvo.id, JSON.parse(String(f.get("layout") ?? "")), Number(f.get("version")));
      if (r.ok) console.log(`[mundo] admin salvou o quarto de ${alvo.id}`);
      return r.ok ? { ok: true, msg: "Quarto salvo.", version: r.version } : { ok: false, msg: r.erro, conflito: r.conflito };
    }
    throw data("Ação desconhecida", { status: 400 });
  } catch (e) {
    if (e instanceof Response) throw e;
    console.error(`[mundo] prévia do quarto ${intent} falhou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { ok: false, msg: "Não deu para salvar agora. Tente de novo." };
  }
}

export default function UsuarioQuarto({ loaderData: d }: Route.ComponentProps) {
  const base = `/admin/users/${d.alvo.id}`;
  return (
    <div className="flex flex-col gap-4">
      <FaixaPrevia usuario={d.alvo} atual="quarto" />
      <QuartoDoUsuario dados={d.dados} opcoes={d.opcoes} acao={`${base}/quarto`} linkQuarto={`${base}/quarto`} linkAvatar={`${base}/avatar`} bonecoPadrao={d.bonecoPadrao} emPainel />
    </div>
  );
}
