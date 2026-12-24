// Confirma a troca de e-mail pelo link enviado ao endereço novo (/configuracoes/email?t=...). Só confirma com o clique no botão (POST),
// para que leitores automáticos de e-mail que abrem links não gastem o link.
import { Form, Link, useNavigation } from "react-router";
import { CheckCircle2, MailCheck, XCircle } from "lucide-react";
import type { Route } from "./+types/confirmar-email";
import { PageHeader } from "~/components/PageHeader";
import { CARTAO, BotaoMarca } from "~/components/base";
import { Pagina } from "~/components/layout/Pagina";
import { mascarar } from "~/server/auth/emails.server";
import { idDaSessao, tokenDoCookie } from "~/server/auth/sessao.server";
import { hasDatabase } from "~/server/db.server";
import { sameOrigin } from "~/server/http.server";
import { confirmarTrocaEmail, estadoTrocaEmail } from "~/server/perfil/conta.server";

export const meta = () => [{ title: "Confirmar novo e-mail | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }, { name: "referrer", content: "no-referrer" }];

const tk = (request: Request) => new URL(request.url).searchParams.get("t") ?? "";

export async function loader({ request }: Route.LoaderArgs) {
  if (!hasDatabase()) return { estado: "invalido" as const, para: null };
  const e = await estadoTrocaEmail(tk(request));
  return { estado: e.estado, para: e.estado === "ok" ? mascarar(e.para) : null };
}

export async function action({ request }: Route.ActionArgs) {
  if (!sameOrigin(request)) return new Response("Origem inválida", { status: 403 });
  const cookie = tokenDoCookie(request);
  const r = await confirmarTrocaEmail(tk(request), cookie ? idDaSessao(cookie) : null);
  return r.ok ? { ok: true as const, erro: null } : { ok: false as const, erro: r.erro };
}

const TEXTO = { invalido: "Este link não é válido.", vencido: "Este link venceu (vale por 30 minutos). Peça a troca de novo em Editar perfil > Conta.", usado: "Este link já foi usado." } as const;

export default function ConfirmarEmail({ loaderData, actionData }: Route.ComponentProps) {
  const busy = useNavigation().state === "submitting";
  return (
    <>
      <PageHeader label="Sua conta" title="Novo" destaque="e-mail" />
      <Pagina semTopo>
        <div className={`${CARTAO} max-w-xl space-y-4 p-4 sm:p-6`}>
          {actionData?.ok ? (
            <>
              <p className="flex items-center gap-2 font-bold text-ok"><CheckCircle2 className="size-5" aria-hidden /> E-mail trocado.</p>
              <p className="text-sm text-ink-soft">Nas outras telas e aparelhos você entra de novo com o e-mail novo.</p>
              <Link to="/configuracoes?aba=conta" className="inline-flex h-11 items-center rounded-full border border-line px-4 font-bold hover:bg-sunken">Voltar para Editar perfil</Link>
            </>
          ) : loaderData.estado !== "ok" ? (
            <p className="flex items-center gap-2 font-semibold text-brand dark:text-glow"><XCircle className="size-5" aria-hidden /> {TEXTO[loaderData.estado]}</p>
          ) : (
            <Form method="post" className="space-y-4">
              <p>Confirmar <strong>{loaderData.para}</strong> como o e-mail da sua conta?</p>
              {actionData && !actionData.ok && <p role="alert" className="font-medium text-brand dark:text-glow">{actionData.erro}</p>}
              <BotaoMarca type="submit" carregando={busy}><MailCheck className="size-4" aria-hidden /> Confirmar troca</BotaoMarca>
            </Form>
          )}
        </div>
      </Pagina>
    </>
  );
}
