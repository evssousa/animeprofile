// Painel das Mensagens (/admin/mensagens). Nesta etapa só a aba de teste: quem, além do dono, vê o sistema enquanto ele está em
// "Para mim". Denúncias entram na fatia 4 (docs/plano-mensagens.md).
import { useFetcher } from "react-router";
import type { Route } from "./+types/mensagens";
import { Aviso, Botao, Cabecalho, Cartao } from "~/components/admin/ui";
import { adminMeta } from "~/lib/admin-meta";
import { log } from "~/server/admin/log.server";
import { requireAdmin } from "~/server/auth/viewer.server";
import { query } from "~/server/db.server";
import { contasDeTeste, gravarContasDeTeste, MAX_CONTAS_TESTE } from "~/server/mensagens/teste.server";

export const meta = () => adminMeta("Mensagens");

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const ids = await contasDeTeste();
  const contas = ids.length ? await query<{ id: string; username: string | null }>(`SELECT id, username FROM profiles WHERE id IN (${ids.map(() => "?").join(",")})`, ids) : [];
  return { contas, max: MAX_CONTAS_TESTE };
}

export async function action({ request }: Route.ActionArgs) {
  await requireAdmin(request);
  const f = await request.formData();
  const ids = await contasDeTeste();
  const tirar = String(f.get("tirar") ?? "");
  if (tirar) {
    await gravarContasDeTeste(ids.filter((i) => i !== tirar));
    await log(tirar, "mensagens_teste", { acao: "tirar" });
    return { ok: true as const };
  }
  const arroba = String(f.get("arroba") ?? "").trim().replace(/^@/, "").toLowerCase();
  const [conta] = await query<{ id: string }>("SELECT id FROM profiles WHERE username = ?", [arroba]);
  if (!conta) return { ok: false as const, erro: "Não achei essa conta. Confira o @." };
  if (!ids.includes(conta.id) && ids.length >= MAX_CONTAS_TESTE) return { ok: false as const, erro: `São no máximo ${MAX_CONTAS_TESTE} contas de teste.` };
  await gravarContasDeTeste([...ids, conta.id]);
  await log(conta.id, "mensagens_teste", { acao: "pôr" });
  return { ok: true as const };
}

export default function AdminMensagens({ loaderData: d }: Route.ComponentProps) {
  const fetcher = useFetcher<typeof action>();
  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-5">
      <Cabecalho titulo="Mensagens" desc="Quem testa com você enquanto o sistema está em Para mim." />
      <Cartao titulo={`Contas de teste (${d.contas.length} de ${d.max})`} dica="Elas só ganham as Mensagens, nunca o painel, e só conversam entre si e com a sua conta.">
        <ul className="mb-4 grid grid-cols-1 gap-2">
          {d.contas.map((c) => (
            <li key={c.id} className="flex min-h-11 items-center gap-3 rounded-xl bg-sunken px-3">
              <span className="min-w-0 flex-1 truncate font-semibold">@{c.username ?? "sem @"}</span>
              <fetcher.Form method="post">
                <input type="hidden" name="tirar" value={c.id} />
                <Botao type="submit">Tirar</Botao>
              </fetcher.Form>
            </li>
          ))}
          {d.contas.length === 0 && <li className="text-ink-soft">Nenhuma conta ainda.</li>}
        </ul>
        <fetcher.Form method="post" className="flex flex-wrap gap-2">
          <input name="arroba" required aria-label="@ da conta" placeholder="@ da conta" autoCapitalize="none" className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 text-base" />
          <Botao type="submit" variante="primario">Adicionar</Botao>
        </fetcher.Form>
        {fetcher.data && !fetcher.data.ok && <Aviso tom="erro">{fetcher.data.erro}</Aviso>}
      </Cartao>
    </div>
  );
}
