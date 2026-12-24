// Um álbum no painel (/admin/figurinhas/:id): raridade, nome e "No sorteio" de cada figurinha.
import { Form, Link, data, useNavigation } from "react-router";
import type { Route } from "./+types/figurinhas-album";
import { Botao, Cabecalho, Cartao, Selo } from "~/components/admin/ui";
import { adminMeta } from "~/lib/admin-meta";
import { RARITIES, RARITY_LABEL } from "~/lib/stickers";
import { exec } from "~/server/db.server";
import { requireAdmin } from "~/server/auth/viewer.server";
import { alternarSorteio, editarFigurinha, figurinhasDoAlbum } from "~/server/stickers/admin-figurinhas.server";

export const meta = () => adminMeta("Álbum de figurinhas");

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireAdmin(request);
  const r = await figurinhasDoAlbum(params.id);
  if (!r) throw data(null, { status: 404 });
  return r;
}

export async function action({ request }: Route.ActionArgs) {
  await requireAdmin(request);
  const f = await request.formData();
  const id = String(f.get("id") ?? "");
  const intent = String(f.get("intent") ?? "");
  let acao = "";
  if (intent === "sorteio") {
    const ativo = f.get("ativo") === "1";
    await alternarSorteio(id, ativo);
    acao = ativo ? "figurinha_no_sorteio" : "figurinha_fora_do_sorteio";
  } else if (intent === "editar") {
    await editarFigurinha(id, { rarity: String(f.get("rarity") ?? ""), name: String(f.get("name") ?? "") });
    acao = "figurinha_editada";
  }
  if (acao) await exec("INSERT INTO admin_log (admin_id, target_user_id, action, detail) VALUES (NULL, NULL, ?, ?)", [acao, JSON.stringify({ sticker: id })]).catch(() => {});
  return { ok: true };
}

export default function AlbumAdmin({ loaderData: d }: Route.ComponentProps) {
  const ocupado = useNavigation().state !== "idle";
  return (
    <div className="space-y-5">
      <Cabecalho titulo={d.album.name} desc={<Link to="/admin/figurinhas" className="underline">Voltar para Figurinhas</Link>} />
      <Cartao>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {d.figurinhas.map((s) => (
            <li key={s.id} className="flex gap-3 rounded-xl border border-line p-3">
              <div className="h-20 w-[60px] shrink-0 overflow-hidden rounded-lg bg-sunken">{s.thumb && <img src={s.thumb} alt="" loading="lazy" className="size-full object-cover" />}</div>
              <div className="min-w-0 flex-1 space-y-2">
                <Form method="post" className="space-y-2">
                  <input type="hidden" name="intent" value="editar" />
                  <input type="hidden" name="id" value={s.id} />
                  <input name="name" defaultValue={s.name ?? ""} placeholder={`Figurinha ${s.numero}`} aria-label="Nome" className="h-10 w-full rounded-lg border border-line bg-surface px-2 text-[0.9rem] max-sm:text-base" />
                  <div className="flex gap-2">
                    <select name="rarity" defaultValue={s.rarity} aria-label="Raridade" className="h-10 flex-1 rounded-lg border border-line bg-surface px-2 text-[0.9rem]">
                      {RARITIES.map((r) => (
                        <option key={r} value={r}>
                          {RARITY_LABEL[r]}
                        </option>
                      ))}
                    </select>
                    <Botao type="submit" ocupado={ocupado}>Salvar</Botao>
                  </div>
                </Form>
                <div className="flex items-center justify-between gap-2 text-[0.8rem]">
                  <span className="text-ink-soft">{s.donos} {s.donos === 1 ? "tem" : "têm"}</span>
                  <Form method="post">
                    <input type="hidden" name="intent" value="sorteio" />
                    <input type="hidden" name="id" value={s.id} />
                    <input type="hidden" name="ativo" value={s.active ? "0" : "1"} />
                    <button type="submit" aria-pressed={s.active} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-3 font-semibold hover:bg-sunken">
                      {s.active ? <Selo tom="ok">No sorteio</Selo> : <Selo tom="neutro">Fora do sorteio</Selo>}
                    </button>
                  </Form>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Cartao>
    </div>
  );
}
