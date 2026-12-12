// E-mails (/admin/emails), só leitura: o que o site enviou (links de senha, avisos) e o que falhou. Endereços sempre mascarados.
import type { Route } from "./+types/emails";
import { Aviso, Cabecalho, Cartao, Numero, Selo, Tabela, Vazio } from "~/components/admin/ui";
import { adminMeta } from "~/lib/admin-meta";
import { emailsRecentes } from "~/server/admin/painel-leitura.server";
import { mailConfigured } from "~/server/mail.server";
import { requireAdmin } from "~/server/auth/viewer.server";

export const meta = () => adminMeta("E-mails");

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  return { ...(await emailsRecentes()), smtp: mailConfigured() };
}

const dh = (s: string) => new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(`${s.replace(" ", "T")}Z`));
const KIND: Record<string, string> = { senha: "Link de senha", aviso_abertura: "Aviso de abertura", teste: "Teste", social_resumo: "Resumo da semana", social_risco: "Sequência em risco" };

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
