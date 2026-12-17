// Link do e-mail de cadastro (/confirmar-conta?t=). O GET só mostra; a conta nasce no POST (leitores de e-mail abrem links).
import { data, Form, Link, redirect, useNavigation } from "react-router";
import { MailCheck, XCircle } from "lucide-react";
import type { Route } from "./+types/confirmar-conta";
import { AuthMoldura } from "~/components/AuthMoldura";
import { SubmitButton } from "~/components/form";
import { safeRedirect } from "~/lib/safe-redirect";
import { confirmarPedido, estadoPedido } from "~/server/auth/cadastro.server";
import { sameOrigin } from "~/server/http.server";

export const meta = () => [{ title: "Confirmar conta | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }, { name: "referrer", content: "no-referrer" }];

const token = (request: Request) => (new URL(request.url).searchParams.get("t") ?? "").slice(0, 100);

export async function loader({ request }: Route.LoaderArgs) {
  return estadoPedido(token(request));
}

export async function action({ request }: Route.ActionArgs) {
  if (!sameOrigin(request)) return new Response("Origem inválida", { status: 403 });
  const r = await confirmarPedido(request, token(request));
  if (r.estado !== "ok") return data({ estado: r.estado });
  const headers = new Headers();
  for (const c of r.cookies) headers.append("Set-Cookie", c);
  const depois = r.redirect ? `&redirect=${encodeURIComponent(safeRedirect(r.redirect, "/"))}` : "";
  return redirect(`/boas-vindas?novo=1${r.trocouUsername ? "&u=1" : ""}${depois}`, { headers });
}

const botaoLink = "mt-5 flex h-12 w-full items-center justify-center rounded-[9px] bg-brand font-bold text-brand-ink hover:brightness-110";
const PROBLEMAS = {
  vencido: { texto: "Este link venceu (ele vale 24 horas).", para: "/cadastro", botao: "Criar a conta de novo" },
  usado: { texto: "Este link já foi usado. Sua conta já existe.", para: "/login", botao: "Entrar" },
  invalido: { texto: "Este link não é válido. Copie o endereço inteiro do e-mail.", para: "/cadastro", botao: "Criar conta" },
  ja_existe: { texto: "Este e-mail já tem conta.", para: "/login", botao: "Entrar" },
  fechado: { texto: "O login está fechado agora. Tente mais tarde.", para: "/", botao: "Ir para a página inicial" },
} as const;

export default function ConfirmarConta({ loaderData, actionData }: Route.ComponentProps) {
  const busy = useNavigation().state === "submitting";
  const resposta = actionData && "estado" in actionData ? actionData.estado : undefined;
  // Depois do envio o loader roda de novo e vê o link como usado: a resposta do envio manda.
  const estado = resposta ?? loaderData.estado;
  return (
    <AuthMoldura titulo="Confirmar conta">
      {estado === "ok" ? (
        loaderData.estado === "ok" && (
          <>
            <h2 className="font-display text-[1.4rem] font-bold">Confirme sua conta</h2>
            <p className="mt-2 break-words">
              Criar a conta <strong>@{loaderData.username}</strong> para <strong>{loaderData.email}</strong>?
            </p>
            <Form method="post" replace className="mt-5">
              <SubmitButton busy={busy} busyLabel="Criando sua conta..." className="h-12 w-full">
                <MailCheck className="size-[18px]" aria-hidden /> Confirmar e entrar
              </SubmitButton>
            </Form>
            <p className="mt-3 text-center text-[0.82rem] text-ink-soft">Não foi você? Feche esta página: nenhuma conta será criada.</p>
          </>
        )
      ) : (
        <div className="flex flex-col items-center text-center">
          <XCircle className="size-12 text-brand" aria-hidden />
          <p className="mt-3 font-semibold">{PROBLEMAS[estado].texto}</p>
          <Link to={PROBLEMAS[estado].para} className={botaoLink}>
            {PROBLEMAS[estado].botao}
          </Link>
          {estado === "ja_existe" && (
            <Link to="/esqueci-senha" className="mt-3 text-[0.9rem] font-semibold text-link underline">
              Esqueceu a senha?
            </Link>
          )}
        </div>
      )}
    </AuthMoldura>
  );
}
