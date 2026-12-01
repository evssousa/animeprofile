// Quarto de teste (/admin/quarto/teste): monta um quarto e passeia com o boneco, como o usuário vai fazer. O editor é o
// EditorLugar (o mesmo dos quartos-modelo). docs/plano-quarto-otaku.md, Tela 4.
import { data, useFetcher } from "react-router";
import { CopyPlus } from "lucide-react";
import type { Route } from "./+types/quarto-teste";
import { Aviso, Botao, Cabecalho } from "~/components/admin/ui";
import { EditorLugar } from "~/components/mundo/EditorLugar";
import { adminMeta } from "~/lib/admin-meta";
import { requireAdmin } from "~/server/auth/viewer.server";
import { dadosDoEditor } from "~/server/mundo/editor-lugar.server";
import { obterLugarPainel, obterLugarTeste, salvarLugar } from "~/server/mundo/lugares.server";

export const meta = () => adminMeta("Quarto de teste · Quarto otaku");

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  try {
    return { erro: false as const, dados: await dadosDoEditor(await obterLugarTeste()) };
  } catch (e) {
    console.error(`[quarto] quarto de teste não carregou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { erro: true as const, dados: null };
  }
}

type Resp = { ok: boolean; msg: string; version?: number; conflito?: boolean };

export async function action({ request }: Route.ActionArgs): Promise<Resp> {
  await requireAdmin(request);
  const f = await request.formData();
  if (f.get("intent") !== "salvar") throw data("Ação desconhecida", { status: 400 });
  try {
    // só grava no quarto de teste do painel, nunca num id qualquer vindo do formulário
    const lugar = await obterLugarPainel(Number(f.get("lugar")), "teste");
    if (!lugar) return { ok: false, msg: "Quarto não encontrado." };
    const r = await salvarLugar(lugar.id, JSON.parse(String(f.get("layout") ?? "")), Number(f.get("version")));
    return r.ok ? { ok: true, msg: "Quarto salvo.", version: r.version } : { ok: false, msg: r.erro, conflito: r.conflito };
  } catch (e) {
    console.error(`[quarto] salvar quarto falhou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { ok: false, msg: "Não deu para salvar agora. Tente de novo." };
  }
}

export default function QuartoTeste({ loaderData: d }: Route.ComponentProps) {
  if (d.erro || !d.dados) {
    return (
      <div className="flex flex-col gap-4">
        <Cabecalho titulo="Quarto de teste" />
        <Aviso tom="erro">Não consegui abrir o quarto de teste agora. Tente recarregar.</Aviso>
      </div>
    );
  }
  return (
    <EditorLugar
      dados={d.dados}
      titulo="Quarto de teste"
      desc="Monte um quarto e passeie com o boneco, como o usuário vai fazer. Só você vê."
      pilula="Quarto de teste"
      acoesExtras={({ sujo }) => <SalvarComoModelo sujo={sujo} />}
    />
  );
}

/** Cria um quarto-modelo com o que está salvo no quarto de teste. */
function SalvarComoModelo({ sujo }: { sujo: boolean }) {
  const f = useFetcher<{ ok: boolean; msg: string }>();
  return (
    <span className="inline-flex flex-col">
      <f.Form method="post" action="/admin/quarto/modelos">
        <input type="hidden" name="intent" value="do-teste" />
        <Botao icone={CopyPlus} type="submit" ocupado={f.state !== "idle"} disabled={sujo} title={sujo ? "Salve o quarto antes de virar modelo." : undefined}>
          Salvar como modelo
        </Botao>
      </f.Form>
      {f.data && !f.data.ok && <span className="text-[0.75rem] text-brand dark:text-glow">{f.data.msg}</span>}
    </span>
  );
}
