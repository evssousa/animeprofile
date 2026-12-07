// Página do mundo otaku com o login fechado: o "volta em breve" das contas e, para o admin das variáveis (que não é conta
// de usuário), o caminho para a prévia pela ficha. docs/plano-quarto-otaku.md, entrega 5, passo 87.
import { Link } from "react-router";
import { ContasEmBreveConteudo } from "~/components/ContasEmBreveConteudo";
import { Notice } from "~/components/form";
import { CONTEINER } from "~/lib/layout";

/** Login fechado: o "volta em breve" de sempre e, para o admin, o caminho para a prévia. */
export function Fechado({ label, admin }: { label: string; admin: boolean }) {
  return (
    <>
      {admin && (
        <div className={`${CONTEINER} pt-6`}>
          <Notice tone="ok">
            Você entrou como administrador, que não é uma conta de usuário. Para ver o quarto de alguém, abra a ficha em{" "}
            <Link to="/admin/users" className="font-semibold underline">Usuários</Link>.
          </Notice>
        </div>
      )}
      <ContasEmBreveConteudo label={label} />
    </>
  );
}
