// Bloco de cadastros do painel Segurança (docs/plano-cadastro.md, fatia 7).
import { useRef, useState } from "react";
import { Form, Link } from "react-router";
import { Aviso, Botao, Cartao, Confirmar, Numero, Selo, Tabela, Vazio } from "~/components/admin/ui";
import type { cadastrosResumo } from "~/server/admin/cadastros.server";

type Dados = Awaited<ReturnType<typeof cadastrosResumo>>;

const campo = "h-11 min-w-0 flex-1 rounded-full border border-line bg-surface px-4 text-[1rem] sm:h-10 sm:text-[0.9rem]";

export function CadastrosPainel({ d, busca, erro, data }: { d: Dados; busca: string; erro?: string; data: (s: string) => string }) {
  const [confirmando, setConfirmando] = useState(false);
  const cancelar = useRef<HTMLFormElement>(null);
  return (
    <>
      <h2 className="pt-2 text-[1.1rem] font-display font-bold">Contas novas</h2>
      {d.tetoDia && (
        <Aviso tom="erro">
          O teto de contas novas de hoje foi atingido. Ajuste em <Link to="/admin/configuracoes?grupo=Cadastro" className="underline">Custos → Cadastro</Link> ou feche em{" "}
          <Link to="/admin/sistemas" className="underline">Sistemas</Link>.
        </Aviso>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Numero rotulo="Pedidos (24 h)" valor={d.pedidos} />
        <Numero rotulo="Contas novas (24 h)" valor={d.contas} />
        <Numero rotulo="Confirmaram" valor={d.confirmaram === null ? "—" : `${d.confirmaram}%`} sub="dos pedidos de 24 h" />
        <Numero rotulo="Captcha" valor={<Selo tom={d.captcha ? "ok" : "neutro"}>{d.captcha ? "ligado" : "sem chaves"}</Selo>} />
      </div>
      <Cartao titulo="Cadastros recentes">
        <Tabela
          colunas={[{ rotulo: "Conta" }, { rotulo: "E-mail" }, { rotulo: "Quando" }, { rotulo: "Alertas" }]}
          linhas={d.recentes.map((c) => [
            <Link key="c" to={`/admin/users/${c.id}`} className="font-semibold text-link">{c.username ? `@${c.username}` : "ver ficha"}</Link>,
            c.email,
            data(c.quando),
            <span key="a" className="flex flex-wrap gap-1">
              {c.nomeGerado && <Selo tom="aviso">nome gerado</Selo>}
              {c.mesmaRede && <Selo tom="aviso">mesma rede</Selo>}
              {!c.nomeGerado && !c.mesmaRede && "—"}
            </span>,
          ])}
          vazio={<Vazio titulo="Nenhuma conta nova ainda" />}
        />
      </Cartao>
      <Cartao titulo="Esperando confirmação" dica="Pedidos cujo link de e-mail ainda vale.">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[0.95rem]">{d.pendentes} {d.pendentes === 1 ? "pedido" : "pedidos"}</p>
          <Form method="post" ref={cancelar}>
            <input type="hidden" name="intent" value="cancelar_pendentes" />
            <Botao variante="perigo" disabled={!d.pendentes} onClick={() => setConfirmando(true)}>Cancelar pedidos pendentes</Botao>
          </Form>
        </div>
        <Confirmar
          aberto={confirmando}
          titulo="Cancelar pedidos pendentes?"
          texto="Os links já enviados deixam de valer. Quem quiser a conta precisa se cadastrar de novo."
          botao="Cancelar pedidos"
          onCancelar={() => setConfirmando(false)}
          onConfirmar={() => {
            setConfirmando(false);
            cancelar.current?.requestSubmit();
          }}
        />
      </Cartao>
      <Cartao titulo="Domínios bloqueados" dica={`${d.totalDominios} provedores de e-mail temporário não podem criar conta.`}>
        <div className="flex flex-col gap-3">
          {erro && <Aviso tom="erro">{erro}</Aviso>}
          <Form method="post" className="flex flex-wrap gap-2">
            <input type="hidden" name="intent" value="bloquear" />
            <input name="dominio" required placeholder="exemplo.com" aria-label="Domínio a bloquear" className={campo} />
            <Botao type="submit">Bloquear domínio</Botao>
          </Form>
          <Form method="get" className="flex flex-wrap gap-2">
            <input name="dominio" defaultValue={busca} placeholder="Buscar" aria-label="Buscar domínio" className={campo} />
            <Botao type="submit">Buscar</Botao>
          </Form>
          <ul className="flex flex-col divide-y divide-line">
            {d.dominios.map((dom) => (
              <li key={dom} className="flex items-center justify-between gap-3 py-1.5">
                <span className="min-w-0 [overflow-wrap:anywhere] text-[0.9rem]">{dom}</span>
                <Form method="post">
                  <input type="hidden" name="intent" value="liberar" />
                  <input type="hidden" name="dominio" value={dom} />
                  <Botao type="submit">Liberar</Botao>
                </Form>
              </li>
            ))}
          </ul>
          {!d.dominios.length && <Vazio titulo="Nada encontrado" />}
        </div>
      </Cartao>
    </>
  );
}
