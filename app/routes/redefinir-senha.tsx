// Define a senha pelo link do e-mail (/redefinir-senha?t=...). Uso único, 30 min. Ao salvar: grava scrypt, confirma o e-mail,
// derruba as outras sessões da conta e (se a conta puder entrar agora) já entra.
import { data, Form, Link, redirect, useNavigation } from "react-router";
import type { Route } from "./+types/redefinir-senha";
import { AuthMoldura } from "~/components/AuthMoldura";
import { Notice, PasswordField, SubmitButton } from "~/components/form";
import { lerAbertura, podeEntrar } from "~/server/auth/abertura.server";
import { hashPassword } from "~/server/auth/senha.server";
import { criarSessao, encerrarTodas } from "~/server/auth/sessao.server";
import { consumirToken, estadoToken } from "~/server/auth/tokens.server";
import { exec, hasDatabase, query } from "~/server/db.server";
import { sameOrigin } from "~/server/http.server";

export const meta = () => [{ title: "Nova senha | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }, { name: "referrer", content: "no-referrer" }];

const token = (request: Request) => new URL(request.url).searchParams.get("t") ?? "";

export async function loader({ request }: Route.LoaderArgs) {
  if (!hasDatabase()) return { estado: "invalido" as const };
  return { estado: (await estadoToken(token(request))).estado };
}

export async function action({ request }: Route.ActionArgs) {
  if (!sameOrigin(request)) return data({ erro: "origem" as const }, { status: 403 });
  const form = await request.formData();
  const senha = String(form.get("senha") ?? "");
  const repetir = String(form.get("repetir") ?? "");
  if (senha.length < 8 || senha.length > 200) return data({ erro: "curta" as const }, { status: 400 });
  if (senha !== repetir) return data({ erro: "diferente" as const }, { status: 400 });
  const t = token(request);
  const { estado, userId } = await estadoToken(t);
  if (estado !== "ok" || !userId) return data({ erro: "link" as const }, { status: 400 });
  if (!(await consumirToken(t))) return data({ erro: "link" as const }, { status: 400 });

  await exec("UPDATE users SET password_hash = ?, email_confirmed_at = COALESCE(email_confirmed_at, UTC_TIMESTAMP(3)), edited_at = UTC_TIMESTAMP(3) WHERE id = ?", [await hashPassword(senha), userId]);
  await encerrarTodas(userId);
  const [conta] = await query<{ status: string; suspended_until: string | null; released_at: string | null; terms_version: string | null }>(
    "SELECT status, suspended_until, released_at, terms_version FROM users WHERE id = ?",
    [userId],
  );
  if (!conta || !podeEntrar(conta, await lerAbertura()).ok) return redirect("/login?senha=ok");
  const { cookies } = await criarSessao(userId, request);
  const headers = new Headers();
  for (const c of cookies) headers.append("Set-Cookie", c);
  return redirect(conta.terms_version ? "/" : "/aceite", { headers });
}

const TEXTO_LINK = {
  invalido: "Este link não é válido.",
  vencido: "Este link venceu (vale por 30 minutos).",
  usado: "Este link já foi usado.",
} as const;

export default function RedefinirSenha({ loaderData, actionData }: Route.ComponentProps) {
  const busy = useNavigation().state === "submitting";
  const estado = actionData?.erro === "link" ? "invalido" : loaderData.estado;
  return (
    <AuthMoldura titulo="Nova senha">
      <h2 className="font-display text-[1.4rem] font-bold">Crie sua senha</h2>
      {estado !== "ok" ? (
        <div className="mt-4 flex flex-col gap-4">
          <Notice tone="erro">{TEXTO_LINK[estado]}</Notice>
          <Link to="/esqueci-senha" className="font-semibold text-link underline">
            Pedir outro link
          </Link>
        </div>
      ) : (
        <Form method="post" replace className="mt-4 flex flex-col gap-4">
          {actionData?.erro && actionData.erro !== "link" && (
            <Notice tone="erro">{actionData.erro === "curta" ? "Use pelo menos 8 caracteres." : actionData.erro === "diferente" ? "As senhas não são iguais." : "Pedido recusado. Recarregue a página."}</Notice>
          )}
          <PasswordField label="Nova senha" name="senha" autoComplete="new-password" maxLength={200} />
          <PasswordField label="Repetir a senha" name="repetir" autoComplete="new-password" maxLength={200} />
          <SubmitButton busy={busy} busyLabel="Salvando..." className="h-12 w-full">
            Salvar e entrar
          </SubmitButton>
        </Form>
      )}
    </AuthMoldura>
  );
}
