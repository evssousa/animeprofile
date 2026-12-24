// Descadastro de e-mail (/unsubscribe?token=...): o link está nos e-mails já enviados. Por obrigação legal o pedido é
// guardado; na importação das contas ele entra na lista de e-mails suprimidos.
import { Form, useNavigation } from "react-router";
import type { Route } from "./+types/unsubscribe";
import { Notice, SubmitButton } from "~/components/form";
import { CARTAO } from "~/components/base";
import { PageHeader } from "~/components/PageHeader";
import { saveInbox } from "~/server/inbox.server";
import { descadastrarPorToken } from "~/server/perfil/privacidade.server";
import { descadastrarSocial, ehTokenSocial } from "~/server/social/email-social.server";
import { PAGINA_SEM_TOPO } from "~/lib/layout";

const TOKEN_RE = /^[A-Za-z0-9._-]{8,200}$/;

export async function loader({ request }: Route.LoaderArgs) {
  const bruto = new URL(request.url).searchParams.get("token") ?? "";
  const token = TOKEN_RE.test(bruto) ? bruto : "";
  // o link dos avisos do Quarto e dos amigos desliga só eles
  return { token, social: token ? await ehTokenSocial(token).catch(() => false) : false };
}

export function meta() {
  return [{ title: "Cancelar e-mails | Anime Profile" }, { name: "robots", content: "noindex" }];
}

export async function action({ request }: Route.ActionArgs) {
  const form = await request.formData();
  // o "cancelar inscrição" do provedor de e-mail manda o POST sem formulário nosso: o token vem no endereço
  const token = String(form.get("token") ?? new URL(request.url).searchParams.get("token") ?? "");
  if (!TOKEN_RE.test(token)) return { ok: false as const };
  if (await descadastrarSocial(token).catch(() => false)) return { ok: true };
  const ok = await saveInbox("descadastro", request, { subject: "Pedido de descadastro", body: "Descadastro pelo link do e-mail.", extra: { token } });
  await descadastrarPorToken(token).catch(() => false);
  return { ok };
}

export default function Unsubscribe({ loaderData, actionData }: Route.ComponentProps) {
  const busy = useNavigation().state === "submitting";
  const oque = loaderData.social ? "avisos do Quarto e dos amigos" : "e-mails do Anime Profile";
  return (
    <>
      <PageHeader label="E-mails" title={loaderData.social ? "Cancelar avisos por e-mail" : "Cancelar e-mails do Anime Profile"} intro={`Confirme para não receber mais ${oque}.`} />
      <div className={PAGINA_SEM_TOPO}>
      <div className={`${CARTAO} max-w-xl p-5 sm:p-6`}>
        {actionData?.ok ? (
          <Notice tone="ok">Pronto: você não vai receber mais {oque}.</Notice>
        ) : !loaderData.token ? (
          <Notice tone="erro">Este link está incompleto. Abra de novo o link do e-mail ou escreva para contato@animeprofile.com.br.</Notice>
        ) : (
          <Form method="post" className="flex flex-col gap-4">
            {actionData && !actionData.ok && <Notice tone="erro">Não deu para registrar agora. Tente de novo daqui a pouco.</Notice>}
            <input type="hidden" name="token" value={loaderData.token} />
            <div>
              <SubmitButton busy={busy}>{loaderData.social ? "Cancelar avisos" : "Cancelar e-mails"}</SubmitButton>
            </div>
          </Form>
        )}
      </div>
      </div>
    </>
  );
}
