// Agendamentos (/admin/agendamentos), só leitura: as tarefas automáticas, a última execução e os erros da semana.
import type { Route } from "./+types/agendamentos";
import { Cabecalho, Cartao, Selo, Tabela, Vazio } from "~/components/admin/ui";
import { adminMeta } from "~/lib/admin-meta";
import { agendamentos } from "~/server/admin/painel-leitura.server";
import { requireAdmin } from "~/server/auth/viewer.server";

export const meta = () => adminMeta("Agendamentos");

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  return agendamentos();
}

const dh = (s: string | null) => (s ? new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(`${s.replace(" ", "T")}Z`)) : "—");

export default function Agendamentos({ loaderData: d }: Route.ComponentProps) {
  return (
    <div className="space-y-5">
      <Cabecalho titulo="Agendamentos" desc="Tarefas automáticas do site (horário de Brasília). Só leitura." />
      <Cartao>
        <Tabela
          colunas={[{ rotulo: "Tarefa" }, { rotulo: "Agenda" }, { rotulo: "Última" }, { rotulo: "Próxima" }, { rotulo: "Situação" }]}
          linhas={d.jobs.map((j) => [
            j.name,
            <code key="s" className="text-[0.8rem]">{j.schedule}</code>,
            dh(j.last_run_at),
            dh(j.next_run_at),
            <Selo key="t" tom={!j.enabled ? "neutro" : j.last_status === "error" ? "erro" : "ok"}>{!j.enabled ? "desligada" : j.last_status === "error" ? "erro" : (j.last_status ?? "aguardando")}</Selo>,
          ])}
          vazio={<Vazio titulo="Nenhuma tarefa registrada" />}
        />
      </Cartao>
      <Cartao titulo="Erros dos últimos 7 dias">
        <Tabela colunas={[{ rotulo: "Tarefa" }, { rotulo: "Quando" }, { rotulo: "Mensagem" }]} linhas={d.erros.map((e) => [e.job, dh(e.started_at), e.message ?? "—"])} vazio={<Vazio titulo="Sem erros na semana" />} />
      </Cartao>
    </div>
  );
}
