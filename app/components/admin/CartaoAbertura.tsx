// Chave do login dos usuários (Fechado · Só a lista · Todos) e "Encerrar todas as sessões", no topo de Usuários.
// As ações vão para a action de /admin/users.
import { useState } from "react";
import { useFetcher } from "react-router";
import { LogOut, ShieldCheck } from "lucide-react";
import { Aviso, Botao, Confirmar } from "~/components/admin/ui";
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

      <section className="rounded-[14px] bg-night p-5 text-night-ink">
        <h2 className="flex items-center gap-2 text-[1.05rem] font-bold">
          <ShieldCheck className="size-5" aria-hidden /> Login dos usuários
        </h2>
        <div role="radiogroup" aria-label="Quem pode entrar" className="mt-4 grid grid-cols-3 gap-1 rounded-full bg-white/10 p-1">
          {MODOS.map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={resumo.modo === m}
              disabled={ocupado}
              onClick={() => resumo.modo !== m && escolher(m)}
              className={`h-11 rounded-full px-2 text-[0.9rem] font-bold transition-colors disabled:opacity-60 ${resumo.modo === m ? "bg-brand text-brand-ink" : "hover:bg-white/10"}`}
            >
              {ROTULOS[m]}
            </button>
          ))}
        </div>
        <p className="mt-3 text-[0.9rem] text-night-ink/80">{EXPLICA[resumo.modo]}</p>
        <p className="mt-3 text-[0.85rem] text-night-ink/70 tabular-nums">
          Liberados: {resumo.liberados} de {resumo.total} · Sessões ativas agora: {resumo.sessoes}
        </p>
        <button type="button" disabled={ocupado} onClick={() => setPedido("encerrar")} className="mt-3 inline-flex h-11 items-center gap-2 rounded-full border border-white/25 px-4 text-[0.9rem] font-bold hover:bg-white/10 disabled:opacity-60">
          <LogOut className="size-4" aria-hidden /> Encerrar todas as sessões
        </button>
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
