// Primeiro login depois da volta: aceitar os Termos e a Privacidade novos (grava users.terms_version). Recusar sai da conta.
import { Form, Link, redirect, useNavigation } from "react-router";
import { CheckCircle2 } from "lucide-react";
import type { Route } from "./+types/aceite";
import { AuthMoldura } from "~/components/AuthMoldura";
import { SubmitButton } from "~/components/form";
import { safeRedirect } from "~/lib/safe-redirect";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { TERMOS_VERSAO } from "~/lib/legal";
import { query, tx, uuidv7 } from "~/server/db.server";
import { sameOrigin } from "~/server/http.server";

export { TERMOS_VERSAO };
export const meta = () => [{ title: "Termos | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }];

export async function loader({ request }: Route.LoaderArgs) {
  const u = await obterUsuarioLogado(request);
  if (!u) throw redirect("/login");
  const [conta] = await query<{ origin: string }>("SELECT origin FROM users WHERE id = ?", [u.userId]);
  return { nome: u.nome, importada: conta?.origin === "supabase" };
}

export async function action({ request }: Route.ActionArgs) {
  if (!sameOrigin(request)) return new Response("Origem inválida", { status: 403 });
  const u = await obterUsuarioLogado(request);
  if (!u) throw redirect("/login");
  // Uma transação só: a aceitação e o registro no histórico de consentimentos (aba Privacidade) andam juntos.
  await tx(async (conn) => {
    await conn.execute("UPDATE users SET terms_version = ?, terms_accepted_at = UTC_TIMESTAMP(3) WHERE id = ?", [TERMOS_VERSAO, u.userId]);
    await conn.execute("UPDATE profiles SET tos_accepted_version = ?, tos_accepted_at = UTC_TIMESTAMP(3), privacy_accepted_version = ?, privacy_accepted_at = UTC_TIMESTAMP(3) WHERE id = ?", [TERMOS_VERSAO, TERMOS_VERSAO, u.userId]);
    for (const purpose of ["termos", "privacidade"]) {
      await conn.execute("INSERT INTO user_consents (id, user_id, purpose, granted, version) VALUES (?, ?, ?, 1, ?)", [uuidv7(), u.userId, purpose, TERMOS_VERSAO]);
    }
  });
  throw redirect(safeRedirect(new URL(request.url).searchParams.get("redirect"), "/"));
}

const ITENS = [
  "Mesma conta e mesma senha.",
  "O que você tinha em 15/11 está guardado: moedas, Rubis, figurinhas e molduras.",
] as const;

export default function Aceite({ loaderData }: Route.ComponentProps) {
  const busy = useNavigation().state === "submitting";
  const titulo = loaderData.importada ? "O Anime Profile mudou de casa" : "Atualizamos nossos termos";
  return (
    <AuthMoldura titulo={titulo}>
      <h2 className="font-display text-[1.4rem] font-bold">{titulo}</h2>
      <p className="mt-1 text-[0.92rem] text-ink-soft">Olá, {loaderData.nome}! Antes de continuar:</p>
      <ul className="mt-4 flex flex-col gap-3">
        {(loaderData.importada ? ITENS : []).map((t) => (
          <li key={t} className="flex gap-2.5 text-[0.95rem]">
            <CheckCircle2 className="mt-0.5 size-[18px] shrink-0 text-ok" aria-hidden /> {t}
          </li>
        ))}
        <li className="flex gap-2.5 text-[0.95rem]">
          <CheckCircle2 className="mt-0.5 size-[18px] shrink-0 text-ok" aria-hidden />
          <span>
            Temos novos{" "}
            <Link to="/legal/termos" className="font-semibold text-link underline" target="_blank">
              Termos de Uso
            </Link>{" "}
            e nova{" "}
            <Link to="/legal/privacidade" className="font-semibold text-link underline" target="_blank">
              Política de Privacidade
            </Link>
            .
          </span>
        </li>
      </ul>
      <Form method="post" replace className="mt-6 flex flex-col gap-3">
        <SubmitButton busy={busy} busyLabel="Salvando..." className="h-12 w-full">
          Aceitar e continuar
        </SubmitButton>
      </Form>
      <Form method="post" action="/sair" className="mt-3 text-center">
        <button type="submit" className="text-[0.9rem] font-semibold text-ink-soft underline">
          Agora não
        </button>
      </Form>
    </AuthMoldura>
  );
}
