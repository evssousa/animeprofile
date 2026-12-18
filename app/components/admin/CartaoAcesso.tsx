// Cartão "Acesso" da ficha do usuário (/admin/users/:id): liberar para entrar, link de criar senha, encerrar sessões, suspender.
// As ações vão para a action da própria ficha (intents liberar, tirar-lista, dar-autor, tirar-autor, link-senha, encerrar-sessoes, suspender, reativar).
import { useState } from "react";
import { useFetcher } from "react-router";
import { KeyRound, LogOut, PenLine, ShieldCheck } from "lucide-react";
import { Aviso, Botao, Cartao, Confirmar, Selo } from "~/components/admin/ui";
import { Select, TextArea } from "~/components/form";
import type { Acesso } from "~/server/admin/contas-admin.server";

const dataBR = (s: string) => new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date(`${s.replace(" ", "T")}Z`));

export function CartaoAcesso({ acesso }: { acesso: Acesso }) {
  const f = useFetcher<{ ok: boolean; msg: string }>();
  const [suspender, setSuspender] = useState(false);
  const [encerrar, setEncerrar] = useState(false);
  const ocupado = f.state !== "idle";
  const enviar = (intent: string, extra: Record<string, string> = {}) => f.submit({ intent, ...extra }, { method: "post" });
  const suspenso = acesso.status === "suspenso";
  return (
    <Cartao titulo="Acesso" icone={ShieldCheck} dica="Quem pode entrar depende da chave no topo de Usuários.">
      <div className="flex flex-wrap items-center gap-2">
        {acesso.liberado_em ? <Selo tom="ok">Liberado em {dataBR(acesso.liberado_em)}</Selo> : <Selo>Fora da lista</Selo>}
        {suspenso && <Selo tom="erro">Suspenso{acesso.suspended_until ? ` até ${dataBR(acesso.suspended_until)}` : ""}</Selo>}
        <Selo>{acesso.tem_senha ? "Tem senha" : "Sem senha (só Google)"}</Selo>
      </div>
      {f.data && (
        <div className="mt-3">
          <Aviso tom={f.data.ok ? "ok" : "erro"}>{f.data.msg}</Aviso>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {acesso.liberado_em ? (
          <Botao disabled={ocupado} onClick={() => enviar("tirar-lista")}>
            Tirar da lista
          </Botao>
        ) : (
          <Botao variante="primario" disabled={ocupado} onClick={() => enviar("liberar")}>
            Liberar
          </Botao>
        )}
        <Botao icone={PenLine} disabled={ocupado} onClick={() => enviar(acesso.autor ? "tirar-autor" : "dar-autor")}>
          {acesso.autor ? "Tirar de autor" : "Tornar autor"}
        </Botao>
        <Botao icone={KeyRound} disabled={ocupado} onClick={() => enviar("link-senha")}>
          Enviar link de criar senha
        </Botao>
        <Botao icone={LogOut} disabled={ocupado || acesso.sessoes === 0} onClick={() => setEncerrar(true)}>
          Encerrar sessões ({acesso.sessoes})
        </Botao>
        {suspenso ? (
          <Botao disabled={ocupado} onClick={() => enviar("reativar")}>
            Reativar
          </Botao>
        ) : (
          <Botao variante="perigo" disabled={ocupado} onClick={() => setSuspender(true)}>
            Suspender
          </Botao>
        )}
      </div>

      <Confirmar aberto={encerrar} titulo="Encerrar as sessões desta conta?" texto="Ela terá de entrar de novo em todos os aparelhos." botao="Encerrar" onCancelar={() => setEncerrar(false)} onConfirmar={() => { setEncerrar(false); enviar("encerrar-sessoes"); }} />

      {suspender && (
        <form
          className="mt-4 space-y-3 rounded-xl border border-line bg-sunken p-3"
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            setSuspender(false);
            enviar("suspender", { dias: String(d.get("dias") ?? ""), motivo: String(d.get("motivo") ?? "") });
          }}
        >
          <Select
            label="Por quanto tempo"
            name="dias"
            defaultValue="7"
            options={[
              { value: "1", label: "1 dia" },
              { value: "7", label: "7 dias" },
              { value: "30", label: "30 dias" },
              { value: "0", label: "Sem prazo" },
            ]}
          />
          <TextArea label="Motivo (só a equipe vê)" name="motivo" rows={2} maxLength={500} />
          <div className="flex gap-2">
            <Botao type="submit" variante="perigo">
              Suspender
            </Botao>
            <Botao variante="fantasma" onClick={() => setSuspender(false)}>
              Cancelar
            </Botao>
          </div>
        </form>
      )}
    </Cartao>
  );
}
