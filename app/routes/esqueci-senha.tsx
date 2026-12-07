// Criar ou recuperar a senha por e-mail (quem entrava só com o Google também passa por aqui). A resposta é sempre a mesma,
// exista a conta ou não. Limites: 3 e-mails por conta e 10 por IP a cada hora. docs/plano-fechar-menus-e-abrir-usuarios.md, fatia 3.
import { data, Form, Link, useNavigation } from "react-router";
import { Mail } from "lucide-react";
import type { Route } from "./+types/esqueci-senha";
import { AuthMoldura } from "~/components/AuthMoldura";
import { Honeypot, Notice, SubmitButton, TextField } from "~/components/form";
import { pedirLinkSenha } from "~/server/auth/link-senha.server";
import { hasDatabase } from "~/server/db.server";
import { clientIp, sameOrigin } from "~/server/http.server";

export const meta = () => [{ title: "Esqueceu sua senha? | Anime Profile" }, { name: "robots", content: "noindex, follow" }];

export async function action({ request }: Route.ActionArgs) {
  if (!sameOrigin(request)) return data({ estado: "origem" as const }, { status: 403 });
  if (!hasDatabase()) return data({ estado: "erro" as const }, { status: 503 });
  const form = await request.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 255);
  const igual = data({ estado: "enviado" as const });
  if (String(form.get("site") ?? "") || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return String(form.get("site") ?? "") ? igual : data({ estado: "invalido" as const }, { status: 400 });

  await pedirLinkSenha(clientIp(request) || "local", email); // a resposta é a mesma em qualquer resultado
  return igual;
}

export default function EsqueciSenha({ actionData }: Route.ComponentProps) {
  const busy = useNavigation().state === "submitting";
  const estado = actionData?.estado;
  return (
    <AuthMoldura
      titulo="Esqueceu sua senha?"
      rodape={
        <p className="mt-6 text-center text-[0.95rem] text-ink-soft">
          <Link to="/login" className="font-semibold text-link underline">
            Voltar para o login
          </Link>
        </p>
      }
    >
      {estado === "enviado" ? (
        <div>
          <Notice tone="ok">Se existir uma conta com esse e-mail, enviamos o link. Ele vale por 30 minutos. Olhe também o spam.</Notice>
        </div>
      ) : (
        <Form method="post" replace className="relative flex flex-col gap-4">
          {estado && (
            <Notice tone="erro">{estado === "invalido" ? "Digite um e-mail válido." : estado === "origem" ? "Pedido recusado. Recarregue a página e tente de novo." : "Não foi possível agora. Tente mais tarde."}</Notice>
          )}
          <Honeypot />
          <TextField label="E-mail da conta" name="email" type="email" icon={Mail} autoComplete="email" placeholder="voce@email.com" maxLength={255} />
          <SubmitButton busy={busy} busyLabel="Enviando..." className="h-12 w-full shadow-[0_8px_24px_rgba(194,53,43,.35)]">
            Enviar o link
          </SubmitButton>
        </Form>
      )}
    </AuthMoldura>
  );
}
