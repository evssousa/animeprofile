// Criar ou recuperar a senha por e-mail (quem entrava só com o Google também passa por aqui). A resposta é sempre a mesma,
// exista a conta ou não. Limites: 3 e-mails por conta e 10 por IP a cada hora. docs/plano-fechar-menus-e-abrir-usuarios.md, fatia 3.
import { data, Form, Link, useNavigation } from "react-router";
import { Mail } from "lucide-react";
import type { Route } from "./+types/esqueci-senha";
import { AuthMoldura } from "~/components/AuthMoldura";
import { Honeypot, Notice, SubmitButton, TextField } from "~/components/form";
import { lerAbertura, podeEntrar } from "~/server/auth/abertura.server";
import { enviarLinkSenha, registrarEmail } from "~/server/auth/emails.server";
import { hash16 } from "~/server/auth/senha.server";
import { criarTokenSenha } from "~/server/auth/tokens.server";
import { exec, hasDatabase, query } from "~/server/db.server";
import { clientIp, sameOrigin } from "~/server/http.server";

export const meta = () => [{ title: "Criar ou recuperar senha | Anime Profile" }, { name: "robots", content: "noindex, follow" }];

const POR_CONTA = 3;
const POR_IP = 10;

export async function action({ request }: Route.ActionArgs) {
  if (!sameOrigin(request)) return data({ estado: "origem" as const }, { status: 403 });
  if (!hasDatabase()) return data({ estado: "erro" as const }, { status: 503 });
  const form = await request.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 255);
  const igual = data({ estado: "enviado" as const });
  if (String(form.get("site") ?? "") || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return String(form.get("site") ?? "") ? igual : data({ estado: "invalido" as const }, { status: 400 });

  const ip = hash16(clientIp(request) || "local");
  const ident = hash16(email);
  const [uso] = await query<{ ip: number; conta: number }>(
    "SELECT SUM(ip_hash = ?) AS ip, SUM(ident_hash = ?) AS conta FROM login_attempts WHERE motivo = 'senha_link' AND created_at > UTC_TIMESTAMP(3) - INTERVAL 1 HOUR",
    [ip, ident],
  );
  if (Number(uso?.ip ?? 0) >= POR_IP || Number(uso?.conta ?? 0) >= POR_CONTA) return igual; // não envia, não avisa
  // ok = 1 de propósito: o limite do login só conta tentativas erradas.
  await exec("INSERT INTO login_attempts (ip_hash, ident_hash, ok, motivo) VALUES (?,?,1,'senha_link')", [ip, ident]);

  const [conta] = await query<{ id: string; status: string; suspended_until: string | null; released_at: string | null }>(
    "SELECT id, status, suspended_until, released_at FROM users WHERE email = ?",
    [email],
  );
  if (conta) {
    // Antes da abertura, ou para quem ainda não foi liberado, o link não sai (evita e-mail em massa sem querer).
    if (podeEntrar(conta, await lerAbertura()).ok) {
      const token = await criarTokenSenha(conta.id);
      await enviarLinkSenha(conta.id, email, token);
    } else {
      await registrarEmail(conta.id, email, "senha", "barrado");
    }
  }
  return igual;
}

export default function EsqueciSenha({ actionData }: Route.ComponentProps) {
  const busy = useNavigation().state === "submitting";
  const estado = actionData?.estado;
  return (
    <AuthMoldura
      titulo="Criar ou recuperar senha"
      rodape={
        <p className="mt-6 text-center text-[0.95rem] text-ink-soft">
          <Link to="/login" className="font-semibold text-link underline">
            Voltar para o login
          </Link>
        </p>
      }
    >
      <h2 className="text-[1.25rem] font-extrabold">Criar ou recuperar senha</h2>
      <p className="mt-1 text-[0.92rem] text-ink-soft">Entrava com o Google ou esqueceu a senha? Informe o e-mail da conta e enviaremos um link para criar uma senha nova.</p>
      {estado === "enviado" ? (
        <div className="mt-5">
          <Notice tone="ok">Se existir uma conta com esse e-mail, enviamos o link. Ele vale por 30 minutos. Olhe também o spam.</Notice>
        </div>
      ) : (
        <Form method="post" replace className="relative mt-5 flex flex-col gap-4">
          {estado && (
            <Notice tone="erro">{estado === "invalido" ? "Digite um e-mail válido." : estado === "origem" ? "Pedido recusado. Recarregue a página e tente de novo." : "Não foi possível agora. Tente mais tarde."}</Notice>
          )}
          <Honeypot />
          <TextField label="E-mail da conta" name="email" type="email" icon={Mail} autoComplete="email" placeholder="voce@email.com" maxLength={255} />
          <SubmitButton busy={busy} busyLabel="Enviando..." className="h-12 w-full">
            Enviar o link
          </SubmitButton>
        </Form>
      )}
    </AuthMoldura>
  );
}
