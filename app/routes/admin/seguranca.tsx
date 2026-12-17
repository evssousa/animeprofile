// Segurança (/admin/seguranca), só leitura: entradas e falhas de login nas últimas 24 h, contas suspensas e as últimas ações de acesso.
import type { Route } from "./+types/seguranca";
import { CadastrosPainel } from "~/components/admin/CadastrosPainel";
import { Cabecalho, Cartao, Numero, Tabela, Vazio } from "~/components/admin/ui";
import { adminMeta } from "~/lib/admin-meta";
import { bloquearDominio, cadastrosResumo, cancelarPendentes, liberarDominio } from "~/server/admin/cadastros.server";
import { segurancaResumo } from "~/server/admin/painel-leitura.server";
import { requireAdmin } from "~/server/auth/viewer.server";

export const meta = () => adminMeta("Segurança");

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const busca = new URL(request.url).searchParams.get("dominio") ?? "";
  const [resumo, cadastros] = await Promise.all([segurancaResumo(), cadastrosResumo(busca)]);
  return { ...resumo, cadastros, busca };
}

export async function action({ request }: Route.ActionArgs) {
  await requireAdmin(request); // confere também a origem do POST
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  const dominio = String(form.get("dominio") ?? "");
  if (intent === "cancelar_pendentes") await cancelarPendentes();
  if (intent === "liberar") await liberarDominio(dominio);
  if (intent === "bloquear") {
    const r = await bloquearDominio(dominio);
    if (!r.ok) return { erro: r.erro };
  }
  return { erro: undefined };
}

const dh = (s: string) => new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(`${s.replace(" ", "T")}Z`));
const MOTIVO: Record<string, string> = { ok: "Entrou", credenciais: "Senha ou e-mail errados", sem_senha: "Conta sem senha", fechado: "Login fechado", fora_da_lista: "Fora da lista", suspenso: "Conta suspensa", senha_link: "Pediu link de senha", nao_confirmado: "Falta confirmar o e-mail", cadastro: "Pediu cadastro", cadastro_ok: "Confirmou o cadastro", cadastro_robo: "Robô (isca ou pressa)", cadastro_ja_existe: "Cadastro com e-mail que já tem conta", turnstile_fora: "Captcha fora do ar" };

export default function Seguranca({ loaderData: d, actionData }: Route.ComponentProps) {
  return (
    <div className="space-y-5">
      <Cabecalho titulo="Segurança" desc="Login e cadastro nas últimas 24 horas. As ações sobre uma conta ficam na ficha do usuário." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Numero rotulo="Entradas" valor={d.numeros.entradas} />
        <Numero rotulo="Senhas erradas" valor={d.numeros.falhas} />
        <Numero rotulo="Barradas" valor={d.numeros.bloqueios} sub="fechado, fora da lista ou suspensa" />
        <Numero rotulo="Pedidos de link" valor={d.numeros.senhaLink} />
      </div>
      <Cartao titulo="Por motivo (24 h)">
        <Tabela colunas={[{ rotulo: "Motivo" }, { rotulo: "Vezes", alinhar: "dir" }]} linhas={d.motivos.map((m) => [MOTIVO[m.motivo] ?? m.motivo, Number(m.n)])} vazio={<Vazio titulo="Nada nas últimas 24 horas" />} />
      </Cartao>
      <Cartao titulo="Contas suspensas">
        <Tabela
          colunas={[{ rotulo: "Conta" }, { rotulo: "Até" }, { rotulo: "Motivo" }]}
          linhas={d.suspensas.map((s) => [s.username ? `@${s.username}` : s.email, s.suspended_until ? dh(s.suspended_until) : "sem prazo", s.status_reason ?? "—"])}
          vazio={<Vazio titulo="Nenhuma conta suspensa" />}
        />
      </Cartao>
      <Cartao titulo="Últimas ações de acesso">
        <Tabela colunas={[{ rotulo: "Ação" }, { rotulo: "Quando" }, { rotulo: "Motivo" }]} linhas={d.acoes.map((a) => [a.action.replace(/_/g, " "), dh(a.created_at), a.reason ?? "—"])} vazio={<Vazio titulo="Nenhuma ação ainda" />} />
      </Cartao>
      <CadastrosPainel d={d.cadastros} busca={d.busca} erro={actionData?.erro} data={dh} />
    </div>
  );
}
