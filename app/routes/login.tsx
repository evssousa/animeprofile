// Login (/login), no formato do site antigo: uma página só com o login (sem topo, menu lateral nem rodapé; ver root.tsx). Fase 1 das contas (2026-11-19): só o administrador entra; sem cadastro.
// Contas de todos voltam nas próximas fases (docs/plano-contas-login.md).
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

type Erro = "credenciais" | "bloqueado" | "origem" | "config" | "fora_da_lista" | "suspenso" | "fechado" | "senha_enviada" | "senha_limite" | "senha_falhou";
const MENSAGENS: Record<Erro, string> = {
  credenciais: "E-mail ou senha incorretos.",
  bloqueado: "Muitas tentativas. Espere 15 minutos e tente de novo.",
  origem: "Pedido recusado. Recarregue a página e tente de novo.",
  config: "O login está indisponível agora. Tente mais tarde.",
  fora_da_lista: "Sua conta entra numa das próximas levas. Avisaremos por e-mail.",
  suspenso: "Sua conta está suspensa.",
  fechado: "O login dos usuários está fechado agora. Volte em breve.",
  senha_enviada: "Esta conta ainda não tem senha. Enviamos um e-mail com o link para criar a sua. Ele vale por 30 minutos; olhe também o spam.",
  senha_limite: "Já enviamos o link para criar a senha há pouco. Olhe o e-mail (e o spam) ou tente de novo mais tarde.",
  senha_falhou: "Não deu para enviar o e-mail agora. Tente de novo em alguns minutos.",
};
const MENSAGEM_GOOGLE = "Esta conta foi criada com o Google e ainda não tem senha. Enviamos um e-mail com o link para criar a sua. Ele vale por 30 minutos; olhe também o spam.";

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
  if (!r.ok) return data({ erro: r.erro as Erro, email, google: !!r.google }, { status: r.erro === "bloqueado" ? 429 : r.erro === "senha_enviada" ? 200 : 401 });
  for (const c of r.cookies) headers.append("Set-Cookie", c);
  const destino = safeRedirect(pedido, "/");
  // Pedido de exclusão em andamento: leva direto ao cartão onde dá para cancelar.
  if (r.exclusaoPendente) return redirect("/configuracoes?aba=privacidade#excluir-conta", { headers });
  return redirect(r.precisaAceite ? `/aceite?redirect=${encodeURIComponent(destino)}` : destino, { headers });
}

export default function Login({ actionData, loaderData }: Route.ComponentProps) {
  const aberto = loaderData.modo !== "fechado";
  const [sp] = useSearchParams();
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
                {excluida ? "Pedido de exclusão registrado. Se mudar de ideia, entre na conta em até 7 dias e cancele. " : ""}{senhaCriada ? "Senha criada! " : ""}Bem-vindo de volta! Entre com o mesmo e-mail (ou @usuário) e a senha do site antigo. Sua conta vai receber um link por e-mail para criar a senha. Use{" "}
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

          <Form method="post" replace className="relative flex flex-col gap-4">
            {erro && (
              <div ref={avisoRef} tabIndex={-1} className="outline-none">
                <Notice tone={erro === "senha_enviada" ? "ok" : "erro"}>
                  <span className="flex items-start gap-2">
                    {erro === "bloqueado" && <Clock className="mt-0.5 size-[18px] shrink-0" aria-hidden />}
                    {erro === "senha_enviada" && "google" in (actionData ?? {}) && (actionData as { google?: boolean }).google ? MENSAGEM_GOOGLE : MENSAGENS[erro]}
                  </span>
                </Notice>
              </div>
            )}
            <Honeypot />
            <TextField label="E-mail ou usuário" name="usuario" type="text" icon={User} autoComplete="username" placeholder="voce@email.com ou usuário" maxLength={255} defaultValue={actionData?.email} />
            <PasswordField label="Senha" name="senha" autoComplete="current-password" maxLength={200} optional hint="Entrava com o Google? Deixe em branco: enviamos um link para criar a senha." />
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
