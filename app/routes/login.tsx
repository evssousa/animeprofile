// Login (/login), no formato do site antigo: uma página só com o login (sem topo, menu lateral nem rodapé; ver root.tsx). Fase 1 das contas (2026-11-19): só o administrador entra; sem cadastro.
// Contas de todos voltam nas próximas fases (docs/plano-contas-login.md).
import { useEffect, useRef } from "react";
import { data, Form, Link, redirect, useNavigation, useSearchParams } from "react-router";
import { Clock, User } from "lucide-react";
import type { Route } from "./+types/login";
import { AuthMoldura } from "~/components/AuthMoldura";
import { Honeypot, Notice, PasswordField, SubmitButton, TextField } from "~/components/form";
import { safeRedirect } from "~/lib/safe-redirect";
import { useSistemas } from "~/components/layout/UserMenu";
import { adminConfig, login, registerFail } from "~/server/admin/auth.server";
import { lerAbertura, type ModoAbertura } from "~/server/auth/abertura.server";
import { loginAdminPelaConta } from "~/server/auth/admin-conta.server";
import { entrarUsuario } from "~/server/auth/entrar.server";
import { hasDatabase } from "~/server/db.server";
import { getViewer } from "~/server/auth/viewer.server";
import { clientIp, sameOrigin } from "~/server/http.server";

export const meta = () => [{ title: "Entrar | Anime Profile" }, { name: "robots", content: "noindex, follow" }];

export async function loader({ request }: Route.LoaderArgs) {
  const v = await getViewer(request);
  if (v) {
    const admin = v.papeis.includes("admin");
    const destino = safeRedirect(new URL(request.url).searchParams.get("redirect"), admin ? "/admin" : "/");
    // Conta logada sem ser admin: o painel a mandaria de volta para cá, sem fim. Vai para o início.
    throw redirect(!admin && /^\/admin(?:[/?#]|$)/.test(destino) ? "/" : destino);
  }
  return { modo: (hasDatabase() ? await lerAbertura() : "fechado") as ModoAbertura };
}

type Erro = "credenciais" | "bloqueado" | "origem" | "config" | "fora_da_lista" | "suspenso" | "fechado" | "nao_confirmado";
const MENSAGENS: Record<Erro, string> = {
  credenciais: "E-mail ou senha incorretos.",
  bloqueado: "Muitas tentativas. Espere 15 minutos e tente de novo.",
  origem: "Pedido recusado. Recarregue a página e tente de novo.",
  config: "O login está indisponível agora. Tente mais tarde.",
  fora_da_lista: "Sua conta entra numa das próximas levas. Avisaremos por e-mail.",
  suspenso: "Sua conta está suspensa.",
  fechado: "O login dos usuários está fechado agora. Volte em breve.",
  nao_confirmado: "Falta confirmar seu e-mail. Abra o link que enviamos para você.",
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
    let result = await login(request, email, senha);
    // Senha das variáveis não bateu: a conta do admin também entra com a senha que tem no banco (criada por "Esqueceu sua senha?").
    if (!result.ok && result.error === "credenciais" && hasDatabase()) {
      const viaConta = await loginAdminPelaConta(request, email, senha);
      if (viaConta.ok) result = viaConta;
    }
    if (!result.ok) return data({ erro: result.error as Erro, email }, { status: result.error === "bloqueado" ? 429 : result.error === "config" ? 503 : 401 });
    for (const c of result.cookies) headers.append("Set-Cookie", c);
    return redirect(safeRedirect(pedido), { headers });
  }
  if (!hasDatabase()) return data({ erro: "config" as Erro, email }, { status: 503 });
  const r = await entrarUsuario(request, email, senha);
  if (!r.ok) return data({ erro: r.erro as Erro, email }, { status: r.erro === "bloqueado" ? 429 : 401 });
  for (const c of r.cookies) headers.append("Set-Cookie", c);
  const destino = safeRedirect(pedido, "/");
  // Pedido de exclusão em andamento: leva direto ao cartão onde dá para cancelar.
  if (r.exclusaoPendente) return redirect("/configuracoes?aba=privacidade#excluir-conta", { headers });
  return redirect(r.precisaAceite ? `/aceite?redirect=${encodeURIComponent(destino)}` : destino, { headers });
}

export default function Login({ actionData, loaderData }: Route.ComponentProps) {
  // Com o sistema Meu Perfil ligado o login está de volta: o aviso de "contas em breve" só vale com ele desligado.
  const sistema = useSistemas();
  const aberto = sistema("perfil").visivel || loaderData.modo !== "fechado";
  const cadastro = sistema("cadastro").visivel;
  const [sp] = useSearchParams();
  const voltarPara = sp.get("redirect");
  const senhaCriada = sp.get("senha") === "ok";
  const excluida = sp.get("excluida") === "1";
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
          Ainda não tem conta?{" "}
          {cadastro ? (
            <Link to={voltarPara ? `/cadastro?redirect=${encodeURIComponent(voltarPara)}` : "/cadastro"} className="font-semibold text-link underline">
              Criar conta
            </Link>
          ) : (
            "O cadastro de contas novas está fechado agora."
          )}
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
          {(senhaCriada || excluida) && (
            <Notice tone="ok">{excluida ? "Pedido de exclusão registrado. Se mudar de ideia, entre na conta em até 7 dias e cancele." : "Senha criada! Agora é só entrar."}</Notice>
          )}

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
            <SubmitButton busy={busy} busyLabel="Entrando..." className="h-12 w-full shadow-[0_8px_24px_rgba(194,53,43,.35)]">
              Entrar
            </SubmitButton>
          </Form>
          {erro === "nao_confirmado" && (
            <Form method="post" action="/cadastro" className="mt-3">
              <input type="hidden" name="intent" value="reenviar" />
              <input type="hidden" name="email" value={actionData?.email ?? ""} />
              <button type="submit" className="flex h-11 w-full items-center justify-center rounded-xl border border-line font-semibold hover:bg-sunken">
                Reenviar o link
              </button>
            </Form>
          )}
          {aberto && (
            <Link to="/esqueci-senha" className="mt-3 flex h-11 w-full items-center justify-center rounded-xl border border-line font-semibold hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link">
              Esqueceu sua senha? Criar ou redefinir
            </Link>
          )}
            </AuthMoldura>
  );
}
