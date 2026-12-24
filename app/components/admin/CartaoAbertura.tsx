// Chave do login dos usuários (Fechado · Só a lista · Todos) e "Encerrar todas as sessões", no topo de Usuários.
// As ações vão para a action de /admin/users.
import { useState } from "react";
import { useFetcher } from "react-router";
import { LogOut, ShieldCheck } from "lucide-react";
import { Aviso, Botao, CARTAO_DESTAQUE, Confirmar, corOpcao } from "~/components/admin/ui";
import { MODOS, type ModoAbertura } from "~/lib/abertura";
import type { Resumo } from "~/server/admin/contas-admin.server";

const ROTULOS: Record<ModoAbertura, string> = { fechado: "Fechado", lista: "Só a lista", todos: "Todos" };
const EXPLICA: Record<ModoAbertura, string> = {
  fechado: "Ninguém entra, nem quem já tinha sessão. O site volta a mostrar o aviso de contas em breve.",
  lista: "Só as contas marcadas como liberadas (ficha do usuário → Acesso) entram.",
  todos: "Qualquer conta ativa entra com e-mail e senha.",
};

export function CartaoAbertura({ resumo }: { resumo: Resumo }) {
  const f = useFetcher<{ ok: boolean; msg: string }>();
  const [pedido, setPedido] = useState<ModoAbertura | "encerrar" | null>(null);
  const ocupado = f.state !== "idle";
  const enviar = (dados: Record<string, string>) => f.submit(dados, { method: "post" });
  const escolher = (m: ModoAbertura) => (m === "todos" && resumo.modo !== "todos" ? setPedido("todos") : enviar({ intent: "abertura", modo: m }));
  return (
    <div className="space-y-5">
      {f.data && <Aviso tom={f.data.ok ? "ok" : "erro"}>{f.data.msg}</Aviso>}

      <section className={`${CARTAO_DESTAQUE} p-5 sm:p-6`}>
        <h2 className="flex items-center gap-2 font-display text-[1.1rem] font-bold">
          <ShieldCheck className="size-5 text-brand dark:text-glow" aria-hidden /> Login dos usuários
        </h2>
        <div role="radiogroup" aria-label="Quem pode entrar" className="mt-4 grid max-w-xl grid-cols-3 gap-1 rounded-full border border-line bg-surface p-1">
          {MODOS.map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={resumo.modo === m}
              disabled={ocupado}
              onClick={() => resumo.modo !== m && escolher(m)}
              className={`h-11 rounded-full px-2 text-[0.9rem] font-bold max-[359px]:px-0.5 max-[359px]:text-[0.78rem] transition-colors disabled:opacity-60 ${corOpcao(resumo.modo === m)}`}
            >
              {ROTULOS[m]}
            </button>
          ))}
        </div>
        <p className="mt-3 text-[0.9rem] text-ink-soft">{EXPLICA[resumo.modo]}</p>
        <p className="mt-3 text-[0.85rem] text-ink-soft tabular-nums">
          Liberados: {resumo.liberados} de {resumo.total} · Sessões ativas agora: {resumo.sessoes}
        </p>
        <Botao icone={LogOut} disabled={ocupado} onClick={() => setPedido("encerrar")} className="mt-3">
          Encerrar todas as sessões
        </Botao>
      </section>

      <Confirmar
        aberto={pedido === "todos"}
        titulo="Abrir para todos?"
        texto={`Todas as ${resumo.total} contas ativas poderão entrar com e-mail e senha.`}
        botao="Abrir para todos"
        tom="primario"
        onCancelar={() => setPedido(null)}
        onConfirmar={() => {
          setPedido(null);
          enviar({ intent: "abertura", modo: "todos" });
        }}
      />
      <Confirmar
        aberto={pedido === "encerrar"}
        titulo="Encerrar todas as sessões?"
        texto={`${resumo.sessoes} sessão(ões) ativa(s) serão derrubadas. As pessoas terão de entrar de novo.`}
        botao="Encerrar"
        onCancelar={() => setPedido(null)}
        onConfirmar={() => {
          setPedido(null);
          enviar({ intent: "encerrar" });
        }}
      />
    </div>
  );
}
