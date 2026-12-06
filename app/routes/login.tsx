// Login (/login), no formato do site antigo: uma página só com o login (sem topo, menu lateral nem rodapé; ver root.tsx). Fase 1 das contas (2026-11-19): só o administrador entra; sem cadastro.
// Contas de todos, "esqueci a senha" e o Google voltam nas próximas fases (docs/plano-contas-login.md).
import { useEffect, useRef } from "react";
import { data, Form, Link, redirect, useNavigation, useSearchParams } from "react-router";
import { Clock, Info, User } from "lucide-react";
import type { Route } from "./+types/login";
import { AuthMoldura } from "~/components/AuthMoldura";
import { Honeypot, Notice, PasswordField, SubmitButton, TextField } from "~/components/form";
import { safeRedirect } from "~/lib/safe-redirect";
import { adminConfig, login, registerFail } from "~/server/admin/auth.server";
import { lerAbertura, type ModoAbertura } from "~/server/auth/abertura.server";
import { entrarUsuario } from "~/server/auth/entrar.server";
import { hasDatabase } from "~/server/db.server";
import { getViewer } from "~/server/auth/viewer.server";
import { clientIp, sameOrigin } from "~/server/http.server";

export const meta = () => [{ title: "Entrar | Anime Profile" }, { name: "robots", content: "noindex, follow" }];

export async function loader({ request }: Route.LoaderArgs) {
  const v = await getViewer(request);
  if (v) throw redirect(safeRedirect(new URL(request.url).searchParams.get("redirect"), v.papeis.includes("admin") ? "/admin" : "/"));
  return { modo: (hasDatabase() ? await lerAbertura() : "fechado") as ModoAbertura };
}

type Erro = "credenciais" | "bloqueado" | "origem" | "config" | "fora_da_lista" | "suspenso" | "fechado";
const MENSAGENS: Record<Erro, string> = {
  credenciais: "E-mail ou senha incorretos.",
  bloqueado: "Muitas tentativas. Espere 15 minutos e tente de novo.",
  origem: "Pedido recusado. Recarregue a página e tente de novo.",
  config: "O login está indisponível agora. Tente mais tarde.",
  fora_da_lista: "Sua conta entra numa das próximas levas. Avisaremos por e-mail.",
  suspenso: "Sua conta está suspensa.",
  fechado: "O login dos usuários está fechado agora. Volte em breve.",
};

export async function action({ request }: Route.ActionArgs) {
  if (!sameOrigin(request)) return data({ erro: "origem" as Erro, email: "" }, { status: 403 });
  const form = await request.formData();
  const email = String(form.get("usuario") ?? "").slice(0, 255);
  // campo-isca preenchido: é robô; conta como tentativa errada e responde como se a senha estivesse errada
  if (String(form.get("site") ?? "")) {
    registerFail(clientIp(request) || "local");
    return data({ erro: "credenciais" as Erro, email }, { status: 401 });
  }
  const senha = String(form.get("senha") ?? "").slice(0, 200);
  const pedido = new URL(request.url).searchParams.get("redirect");
  const headers = new Headers();
  // O administrador das variáveis entra como antes; qualquer outra pessoa tenta como conta do banco.
  const cfg = adminConfig();
  const quem = email.trim().replace(/^@/, "").toLowerCase();
  if (quem && (quem === cfg.email || quem === cfg.username)) {
    const result = await login(request, email, senha);
    if (!result.ok) return data({ erro: result.error as Erro, email }, { status: result.error === "bloqueado" ? 429 : result.error === "config" ? 503 : 401 });
    for (const c of result.cookies) headers.append("Set-Cookie", c);
    return redirect(safeRedirect(pedido), { headers });
  }
  if (!hasDatabase()) return data({ erro: "config" as Erro, email }, { status: 503 });
  const r = await entrarUsuario(request, email, senha);
  if (!r.ok) return data({ erro: r.erro as Erro, email }, { status: r.erro === "bloqueado" ? 429 : 401 });
  for (const c of r.cookies) headers.append("Set-Cookie", c);
  const destino = safeRedirect(pedido, "/");
  return redirect(r.precisaAceite ? `/aceite?redirect=${encodeURIComponent(destino)}` : destino, { headers });
}

function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z" />
      <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

export default function Login({ actionData, loaderData }: Route.ComponentProps) {
  const aberto = loaderData.modo !== "fechado";
  const senhaCriada = useSearchParams()[0].get("senha") === "ok";
  const busy = useNavigation().state === "submitting";
  const erro = actionData?.erro as Erro | undefined;
  const avisoRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (erro) avisoRef.current?.focus();
  }, [erro, actionData]);
  return (
    <AuthMoldura
      titulo="Entrar na conta"
      rodape={
        <>
        <p className="mt-6 text-center text-[0.95rem] text-ink-soft">
          Ainda não tem conta? O cadastro de contas novas volta em breve.{" "}
          <Link to="/site-novo" className="font-semibold text-link underline">
            Saiba mais
          </Link>
        </p>
        <p className="mt-3 text-center text-[0.8rem] text-ink-soft">
          Ao entrar, você aceita os{" "}
          <Link to="/legal/termos" className="text-link underline">
            Termos de Uso
          </Link>{" "}
          e a{" "}
          <Link to="/legal/privacidade" className="text-link underline">
            Política de Privacidade
          </Link>
          .
        </p>
        </>
      }
    >
          <div role="note" className="flex gap-3 rounded-xl border border-brand/20 bg-brand-soft px-4 py-3 text-[0.9rem]">
            <Info className="mt-0.5 size-[18px] shrink-0 text-brand dark:text-glow" aria-hidden />
            {aberto ? (
              <p>
                {senhaCriada ? "Senha criada! " : ""}Bem-vindo de volta! Entre com o mesmo e-mail (ou @usuário) e a senha do site antigo. Entrava com o Google? Use{" "}
                <Link to="/esqueci-senha" className="font-semibold text-link underline">
                  Criar ou recuperar senha
                </Link>
                .
              </p>
            ) : (
              <p>
                As contas da comunidade voltam em breve. Por enquanto, só a equipe entra por aqui. O que é seu está guardado.{" "}
                <Link to="/site-novo" className="font-semibold text-link underline">
                  Saiba mais
                </Link>
              </p>
            )}
          </div>

          <button
            type="button"
            disabled
            aria-disabled="true"
            title="Volta junto com as contas"
            className="mt-6 flex h-12 w-full cursor-not-allowed items-center justify-center gap-3 rounded-xl border border-line bg-surface opacity-60"
          >
            <GoogleG />
            <span className="truncate font-semibold">Continuar com Google</span>
            <span className="shrink-0 rounded-full bg-sunken px-2 py-0.5 text-[0.68rem] font-bold tracking-wide text-ink-soft uppercase">Em breve</span>
          </button>

          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-line" />
            <span className="text-[0.7rem] font-bold tracking-[0.18em] text-ink-soft uppercase">Ou entre com e-mail ou usuário</span>
            <span className="h-px flex-1 bg-line" />
          </div>

          <Form method="post" replace className="relative flex flex-col gap-4">
            {erro && (
              <div ref={avisoRef} tabIndex={-1} className="outline-none">
                <Notice tone="erro">
                  <span className="flex items-start gap-2">
                    {erro === "bloqueado" && <Clock className="mt-0.5 size-[18px] shrink-0" aria-hidden />}
                    {MENSAGENS[erro]}
                  </span>
                </Notice>
              </div>
            )}
            <Honeypot />
            <TextField label="E-mail ou usuário" name="usuario" type="text" icon={User} autoComplete="username" placeholder="voce@email.com ou usuário" maxLength={255} defaultValue={actionData?.email} />
            <PasswordField label="Senha" name="senha" autoComplete="current-password" maxLength={200} />
            {aberto && (
              <Link to="/esqueci-senha" className="-mt-2 self-end text-[0.85rem] font-semibold text-link">
                Criar ou recuperar senha
              </Link>
            )}
            <SubmitButton busy={busy} busyLabel="Entrando..." className="h-12 w-full shadow-[0_8px_24px_rgba(194,53,43,.35)]">
              Entrar
            </SubmitButton>
          </Form>
            </AuthMoldura>
  );
}
