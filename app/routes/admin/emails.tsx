// E-mails (/admin/emails): o que o site enviou e o que falhou (endereços sempre mascarados) e o aviso de reabertura.
import { useState } from "react";
import { useFetcher } from "react-router";
import type { Route } from "./+types/emails";
import { Aviso, Botao, Cabecalho, Cartao, Confirmar, Numero, Selo, Tabela, Vazio } from "~/components/admin/ui";
import { adminMeta } from "~/lib/admin-meta";
import { adminConfig } from "~/server/admin/auth.server";
import { emailsRecentes } from "~/server/admin/painel-leitura.server";
import { lerAbertura } from "~/server/auth/abertura.server";
import { contarAviso, enviarTeste, gravarAviso, lerAviso } from "~/server/auth/aviso-contas.server";
import { mailConfigured } from "~/server/mail.server";
import { requireAdmin } from "~/server/auth/viewer.server";
import { sameOrigin } from "~/server/http.server";

export const meta = () => adminMeta("E-mails");

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const [emails, aviso, contagem, modo] = await Promise.all([emailsRecentes(), lerAviso(), contarAviso(), lerAbertura()]);
  return { ...emails, smtp: mailConfigured(), aviso: { ...aviso, ...contagem, aberto: modo === "todos" } };
}

export async function action({ request }: Route.ActionArgs) {
  await requireAdmin(request);
  if (!sameOrigin(request)) return { ok: false, msg: "Pedido recusado. Recarregue a página." };
  const intent = String((await request.formData()).get("intent"));
  if (intent === "teste") {
    const para = adminConfig().email;
    if (!para) return { ok: false, msg: "ADMIN_EMAIL não está configurado." };
    const r = await enviarTeste(para);
    return r.ok ? { ok: true, msg: "Teste enviado para o e-mail do administrador. Confira também o spam." } : { ok: false, msg: `O teste não saiu: ${r.erro}` };
  }
  if (intent === "comecar") {
    if (!mailConfigured() || (await lerAbertura()) !== "todos") return { ok: false, msg: 'Antes, ponha o login em "Todos" (em Usuários) e confira o SMTP.' };
    await gravarAviso(true);
    return { ok: true, msg: "Envio ligado. O primeiro lote sai em até 10 minutos." };
  }
  if (intent === "pausar") {
    await gravarAviso(false);
    return { ok: true, msg: "Envio pausado." };
  }
  return { ok: false, msg: "Pedido inválido." };
}

const dh = (s: string) => new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(`${s.replace(" ", "T")}Z`));
const KIND: Record<string, string> = { senha: "Link de senha", aviso_abertura: "Aviso de abertura", teste: "Teste", social_resumo: "Resumo da semana", social_risco: "Sequência em risco" };

function AvisoReabertura({ a, smtp }: { a: Route.ComponentProps["loaderData"]["aviso"]; smtp: boolean }) {
  const f = useFetcher<typeof action>();
  const [confirmar, setConfirmar] = useState(false);
  const enviar = (intent: string) => f.submit({ intent }, { method: "post" });
  const ocupado = f.state !== "idle";
  return (
    <Cartao titulo="Aviso de reabertura" dica="E-mail aos cadastrados, 20 a cada 10 minutos. Cada pessoa recebe uma vez só." acao={<Selo tom={a.ligado ? "ok" : "neutro"}>{a.ligado ? "enviando" : "parado"}</Selo>}>
      <p className="text-[0.9rem]">
        <strong>{a.enviados}</strong> enviados · <strong>{a.faltam}</strong> na fila{a.desistidos > 0 && <> · <strong>{a.desistidos}</strong> com 3 falhas (não tenta mais)</>}
      </p>
      <div className="mt-3 space-y-2">
        {a.motivoPausa && <Aviso tom="erro">{a.motivoPausa}</Aviso>}
        {!a.aberto && <Aviso tom="aviso">Para começar, o login precisa estar em "Todos" (em Usuários).</Aviso>}
        {f.data && <Aviso tom={f.data.ok ? "ok" : "erro"}>{f.data.msg}</Aviso>}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Botao onClick={() => enviar("teste")} ocupado={ocupado} disabled={!smtp}>Enviar teste para mim</Botao>
        {a.ligado ? (
          <Botao onClick={() => enviar("pausar")} ocupado={ocupado}>Pausar</Botao>
        ) : (
          <Botao variante="primario" onClick={() => setConfirmar(true)} disabled={!smtp || !a.aberto || a.faltam === 0 || ocupado}>Começar envio</Botao>
        )}
      </div>
      <Confirmar aberto={confirmar} titulo="Começar o envio?" texto={`${a.faltam} pessoas vão receber o aviso de reabertura. E-mail enviado não volta.`} botao="Começar" tom="primario" onCancelar={() => setConfirmar(false)} onConfirmar={() => (setConfirmar(false), enviar("comecar"))} />
    </Cartao>
  );
}

export default function Emails({ loaderData: d }: Route.ComponentProps) {
  return (
    <div className="space-y-5">
      <Cabecalho titulo="E-mails" desc="Registro dos e-mails enviados aos usuários (últimos 100)." />
      {!d.smtp && <Aviso tom="aviso">O SMTP não está configurado neste servidor: nenhum e-mail sai.</Aviso>}
      <div className="grid grid-cols-3 gap-3">
        <Numero rotulo="Enviados (7 dias)" valor={d.numeros.enviados} />
        <Numero rotulo="Falhas" valor={d.numeros.falhas} />
        <Numero rotulo="Barrados" valor={d.numeros.barrados} sub="conta ainda fora da lista" />
      </div>
      <AvisoReabertura a={d.aviso} smtp={d.smtp} />
      <Cartao>
        <Tabela
          colunas={[{ rotulo: "Para" }, { rotulo: "Tipo" }, { rotulo: "Quando" }, { rotulo: "Situação" }]}
          linhas={d.linhas.map((l) => [l.to_masked, KIND[l.kind] ?? l.kind, dh(l.created_at), <Selo key={l.id} tom={l.status === "enviado" ? "ok" : l.status === "falhou" ? "erro" : "neutro"}>{l.status}</Selo>])}
          vazio={<Vazio titulo="Nenhum e-mail enviado ainda" />}
        />
      </Cartao>
    </div>
  );
}
