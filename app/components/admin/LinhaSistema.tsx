// Uma linha da tela /admin/sistemas: ícone e estado, descrição, rotas, avisos e os dois interruptores (Para mim · Para todos).
// Valor otimista pelo formData do fetcher; ligar "Para todos" e fechar "Para todos" pedem confirmação.
import { useEffect, useState } from "react";
import { useFetcher } from "react-router";
import { AlertTriangle } from "lucide-react";
import { Confirmar, Interruptor, Selo } from "~/components/admin/ui";
import { recarregarViewer } from "~/components/layout/UserMenu";
import type { ModoAbertura } from "~/lib/abertura";
import { proximoEstado, type EstadoSistema, type Sistema } from "~/lib/sistemas";

const NOME_MODO: Record<ModoAbertura, string> = { fechado: "Fechado", lista: "Só a lista", todos: "Todos" };
const dh = (iso: string) => new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(iso));

export function LinhaSistema({ sistema: s, estado, mudou, avisos, login }: { sistema: Sistema; estado: EstadoSistema; mudou?: string; avisos: string[]; login: ModoAbertura }) {
  const f = useFetcher<{ ok: boolean; msg: string }>();
  const [pedido, setPedido] = useState<"abrir" | "fechar" | null>(null);
  // Depois de salvar, o menu do admin no site (que lê o /api/eu) se atualiza.
  useEffect(() => {
    if (f.data?.ok) recarregarViewer();
  }, [f.data]);

  // Valor otimista enquanto o envio não volta.
  let atual = estado;
  const env = f.formData;
  if (env && env.get("intent") === "mudar") {
    try {
      atual = proximoEstado(estado, env.get("campo") as "admin" | "todos", env.get("valor") === "1");
    } catch {
      atual = estado;
    }
  }
  const ocupado = f.state !== "idle";
  const campoOcupado = env?.get("campo");
  const enviar = (campo: "admin" | "todos", valor: boolean) => f.submit({ intent: "mudar", id: s.id, campo, valor: valor ? "1" : "0" }, { method: "post" });

  const tom = atual.todos ? "ok" : atual.admin ? "info" : "neutro";
  const cor = { ok: "bg-ok-soft text-ok", info: "bg-info-soft text-info", neutro: "bg-sunken text-ink-soft" }[tom];
  const Icone = s.icone;
  const rotas = s.rotas.filter((r) => !r.startsWith("/api"));
  const extras = rotas.length > 3 ? rotas.length - 3 : 0;

  const aoMudarTodos = (v: boolean) => setPedido(v ? "abrir" : "fechar");
  const textoAbrir = (
    <>
      O item aparece no menu de todos e as páginas{rotas.length ? ` (${rotas.join(", ")})` : ""} abrem.
      {s.sitemaps?.length ? " Entram no sitemap." : ""}
      {s.conta !== "nao" && login !== "todos" ? ` O login está em “${NOME_MODO[login]}”: quem não pode entrar vê só a parte pública.` : ""}
      {!s.telaExiste ? " A tela ainda não existe: as pessoas verão “volta em breve”." : ""}
      {avisos.length ? ` ${avisos.join(" ")}` : ""}
    </>
  );

  return (
    <div className="grid grid-cols-1 gap-3 py-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
      <div className="flex min-w-0 gap-3">
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${cor}`}>
          <Icone className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[0.95rem] font-bold">{s.nome}</h3>
            <Selo tom={tom}>{atual.todos ? "No ar" : atual.admin ? "Só você" : "Desligado"}</Selo>
            {!s.telaExiste && <Selo>Tela ainda não existe</Selo>}
            {s.conta === "sim" && <Selo>Precisa de conta</Selo>}
          </div>
          <p className="text-[0.8rem] text-ink-soft">{s.desc}</p>
          {rotas.length > 0 && (
            <p className="font-mono text-[0.72rem] text-ink-soft">
              {rotas.slice(0, 3).join("  ")}
              {extras ? `  +${extras}` : ""}
            </p>
          )}
          {avisos.map((a) => (
            <p key={a} className="mt-1 flex items-center gap-1.5 text-[0.8rem] text-warn">
              <AlertTriangle className="size-3.5 shrink-0" aria-hidden /> {a}
            </p>
          ))}
          {f.data && !f.data.ok && (
            <p role="alert" className="mt-1 text-[0.8rem] font-semibold text-brand dark:text-glow">
              {f.data.msg}
            </p>
          )}
        </div>
      </div>
      <div className="md:text-right">
        <div className="flex items-center justify-between gap-5 md:justify-end">
          <Interruptor
            rotulo="Para mim"
            tom="info"
            ligado={atual.admin}
            ocupado={ocupado && campoOcupado === "admin"}
            disabled={atual.todos}
            dica={atual.todos ? "Inclui você enquanto estiver ligado para todos" : undefined}
            onMudar={(v) => enviar("admin", v)}
          />
          <Interruptor rotulo="Para todos" tom="ok" ligado={atual.todos} ocupado={ocupado && campoOcupado === "todos"} onMudar={aoMudarTodos} />
        </div>
        {mudou && <p className="text-[0.72rem] text-ink-soft">Mudou em {dh(mudou)}</p>}
      </div>

      <Confirmar
        aberto={pedido === "abrir"}
        titulo={`Abrir ${s.nome} para todos?`}
        texto={textoAbrir}
        botao="Abrir para todos"
        tom="primario"
        onCancelar={() => setPedido(null)}
        onConfirmar={() => {
          setPedido(null);
          enviar("todos", true);
        }}
      />
      <Confirmar
        aberto={pedido === "fechar"}
        titulo={`Fechar ${s.nome} para todos?`}
        texto={`A página e o item do menu deixam de existir para visitantes e contas (erro 404, como se o sistema não existisse).${s.sitemaps?.length || s.fixas?.length ? " As páginas saem do sitemap; se ficar fechado por dias, o Google tira essas páginas da busca." : ""}`}
        botao="Fechar"
        onCancelar={() => setPedido(null)}
        onConfirmar={() => {
          setPedido(null);
          enviar("todos", false);
        }}
      />
    </div>
  );
}
