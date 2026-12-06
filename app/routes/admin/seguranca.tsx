// Segurança (/admin/seguranca), só leitura: entradas e falhas de login nas últimas 24 h, contas suspensas e as últimas ações de acesso.
import type { Route } from "./+types/seguranca";
import { Aviso, Cabecalho, Cartao, Numero, Tabela, Vazio } from "~/components/admin/ui";
import { adminMeta } from "~/lib/admin-meta";
import { segurancaResumo } from "~/server/admin/painel-leitura.server";
import { requireAdmin } from "~/server/auth/viewer.server";

export const meta = () => adminMeta("Segurança");

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  return segurancaResumo();
}

const dh = (s: string) => new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(`${s.replace(" ", "T")}Z`));
const MOTIVO: Record<string, string> = { ok: "Entrou", credenciais: "Senha ou e-mail errados", sem_senha: "Conta sem senha", fechado: "Login fechado", fora_da_lista: "Fora da lista", suspenso: "Conta suspensa", senha_link: "Pediu link de senha" };

export default function Seguranca({ loaderData: d }: Route.ComponentProps) {
  return (
    <div className="space-y-5">
      <Cabecalho titulo="Segurança" desc="Login dos usuários nas últimas 24 horas. Só leitura; as ações ficam na ficha do usuário e em Sistemas." />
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
      <Aviso tom="info">Cadastro de contas novas, captcha e limites de contas novas entram quando o cadastro voltar. Hoje valem o limite de tentativas e o campo-isca.</Aviso>
    </div>
  );
}
