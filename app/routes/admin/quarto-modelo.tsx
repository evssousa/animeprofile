// Editor de um quarto-modelo (/admin/quarto/modelos/:id): o mesmo editor do quarto de teste, com nome, descrição e
// status, e a foto do palco tirada ao salvar. O action usa o :id da URL. docs/plano-quarto-otaku.md, entrega 4 (fatia B).
import { useState } from "react";
import { data, redirect, useFetcher } from "react-router";
import { Copy, Home, Trash2 } from "lucide-react";
import type { Route } from "./+types/quarto-modelo";
import { Botao, Confirmar } from "~/components/admin/ui";
import { EditorLugar } from "~/components/mundo/EditorLugar";
import { adminMeta } from "~/lib/admin-meta";
import { requireAdmin } from "~/server/auth/viewer.server";
import { dadosDoEditor } from "~/server/mundo/editor-lugar.server";
import { apagarModelo, copiarLugar, obterLugarPainel, obterLugarTeste, salvarLugar } from "~/server/mundo/lugares.server";

export const meta = () => adminMeta("Quarto-modelo · Quarto otaku");

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireAdmin(request);
  const lugar = await obterLugarPainel(Number(params.id), "modelo");
  if (!lugar) throw data("Quarto-modelo não encontrado", { status: 404 });
  return { dados: await dadosDoEditor(lugar) };
}

type Resp = { ok: boolean; msg: string; version?: number; conflito?: boolean };

export async function action({ request, params }: Route.ActionArgs): Promise<Resp | Response> {
  await requireAdmin(request);
  const f = await request.formData();
  const intent = String(f.get("intent") ?? "");
  const lugar = await obterLugarPainel(Number(params.id), "modelo");
  if (!lugar) return { ok: false, msg: "Quarto-modelo não encontrado." };
  try {
    switch (intent) {
      case "salvar": {
        const meta = f.get("meta");
        const r = await salvarLugar(lugar.id, JSON.parse(String(f.get("layout") ?? "")), Number(f.get("version")), meta ? JSON.parse(String(meta)) : undefined);
        return r.ok ? { ok: true, msg: "Quarto salvo.", version: r.version } : { ok: false, msg: r.erro, conflito: r.conflito };
      }
      case "duplicar": {
        const novo = await copiarLugar(lugar.id, { kind: "modelo", name: `${lugar.name} (cópia)` });
        return novo ? redirect(`/admin/quarto/modelos/${novo}`) : { ok: false, msg: "Não deu para duplicar." };
      }
      case "para-teste": {
        const teste = await obterLugarTeste();
        await copiarLugar(lugar.id, teste.id);
        return redirect("/admin/quarto/teste");
      }
      case "apagar":
        return (await apagarModelo(lugar.id)) ? redirect("/admin/quarto/modelos") : { ok: false, msg: "Não deu para apagar." };
    }
    throw data("Ação desconhecida", { status: 400 });
  } catch (e) {
    if (e instanceof Response) throw e;
    console.error(`[quarto] modelo ${intent} falhou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { ok: false, msg: "Não deu para concluir agora. Tente de novo." };
  }
}

export default function QuartoModelo({ loaderData: d }: Route.ComponentProps) {
  return (
    <EditorLugar
      dados={d.dados}
      titulo={d.dados.lugar.name}
      desc="Quarto de exemplo para a vitrine. Mesmo editor do quarto de teste."
      pilula={d.dados.lugar.name}
      voltar={{ href: "/admin/quarto/modelos", rotulo: "Quartos-modelo" }}
      comMeta
      fotografar
      acoesExtras={({ sujo }) => <AcoesModelo nome={d.dados.lugar.name} sujo={sujo} />}
    />
  );
}

function AcoesModelo({ nome, sujo }: { nome: string; sujo: boolean }) {
  const f = useFetcher<Resp>();
  const [confirmar, setConfirmar] = useState<"para-teste" | "apagar" | null>(null);
  const enviar = (intent: string) => f.submit({ intent }, { method: "post" });
  return (
    <>
      <Botao icone={Home} onClick={() => setConfirmar("para-teste")} disabled={sujo} title={sujo ? "Salve antes de copiar." : undefined}>
        Copiar para o teste
      </Botao>
      <Botao icone={Copy} onClick={() => enviar("duplicar")} ocupado={f.state !== "idle"} disabled={sujo} title={sujo ? "Salve antes de duplicar." : undefined}>
        Duplicar
      </Botao>
      <Botao icone={Trash2} onClick={() => setConfirmar("apagar")}>
        Apagar
      </Botao>
      {f.data && !f.data.ok && <span className="self-center text-[0.75rem] text-brand dark:text-glow">{f.data.msg}</span>}
      <Confirmar
        aberto={confirmar === "para-teste"}
        titulo="Trocar o quarto de teste?"
        texto={`O quarto de teste atual é substituído por “${nome}”. Se ele tiver algo que você quer guardar, salve-o como modelo antes.`}
        botao="Trocar"
        tom="primario"
        onConfirmar={() => (setConfirmar(null), enviar("para-teste"))}
        onCancelar={() => setConfirmar(null)}
      />
      <Confirmar
        aberto={confirmar === "apagar"}
        titulo={`Apagar “${nome}”?`}
        texto="O quarto e as peças dele saem de vez. Os móveis continuam no catálogo."
        botao="Apagar"
        onConfirmar={() => (setConfirmar(null), enviar("apagar"))}
        onCancelar={() => setConfirmar(null)}
      />
    </>
  );
}
