// Figurinhas (/admin/figurinhas): resumo da coleção e do sorteio, destaque da semana e os álbuns com alertas.
import { useState } from "react";
import { Form, Link, redirect, useNavigation } from "react-router";
import { Plus } from "lucide-react";
import type { Route } from "./+types/figurinhas";
import { Aviso, Botao, Cabecalho, Cartao, Janela, Numero, Selo, Vazio } from "~/components/admin/ui";
import { CamposAlbum } from "~/components/admin/FigurinhasEnvio";
import { RarityBar } from "~/components/stickers";
import { adminMeta } from "~/lib/admin-meta";
import { requireAdmin } from "~/server/auth/viewer.server";
import { resumoFigurinhas } from "~/server/stickers/admin-figurinhas.server";
import { criarAlbum, registrarAcaoFigurinhas } from "~/server/stickers/figurinhas-criar.server";

export const meta = () => adminMeta("Figurinhas");

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  return resumoFigurinhas();
}

export async function action({ request }: Route.ActionArgs) {
  await requireAdmin(request);
  const f = await request.formData();
  const r = await criarAlbum({ nome: String(f.get("nome") ?? ""), descricao: String(f.get("descricao") ?? ""), anilist: String(f.get("anilist") ?? "") });
  if (!r.ok) return { erro: r.erro };
  await registrarAcaoFigurinhas("album_criado", { album: r.id });
  return redirect(`/admin/figurinhas/${r.id}`);
}

const nf = new Intl.NumberFormat("pt-BR");

export default function Figurinhas({ loaderData: d, actionData }: Route.ComponentProps) {
  const [novo, setNovo] = useState(false);
  const ocupado = useNavigation().state !== "idle";
  const n = d.numeros;
  return (
    <div className="space-y-5">
      <Cabecalho titulo="Figurinhas" desc="Álbuns, raridades e o que está no sorteio. Quem tem uma figurinha nunca a perde." acoes={<Botao variante="primario" icone={Plus} onClick={() => setNovo(true)}>Novo álbum</Botao>} />
      <Janela aberta={novo} titulo="Novo álbum" onFechar={() => setNovo(false)}>
        <Form method="post" className="space-y-4">
          <p className="text-[0.9rem] text-ink-soft">O álbum começa em rascunho: ninguém vê até você enviar as figurinhas e publicar.</p>
          {actionData?.erro && <Aviso tom="erro">{actionData.erro}</Aviso>}
          <CamposAlbum />
          <div className="flex justify-end">
            <Botao type="submit" variante="primario" ocupado={ocupado}>Criar rascunho</Botao>
          </div>
        </Form>
      </Janela>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Numero rotulo="Álbuns" valor={nf.format(n.albuns)} />
        <Numero rotulo="Figurinhas" valor={nf.format(n.figurinhas)} sub={`${nf.format(n.fora)} fora do sorteio`} />
        <Numero rotulo="Colecionadores" valor={nf.format(n.colecionadores)} />
        <Numero rotulo="Pacotes em 30 dias" valor={nf.format(n.pacotes)} sub={`${nf.format(n.ap)} AP · ${nf.format(n.rubis)} Rubis`} />
      </div>
      <Cartao titulo="Destaque da semana">
        {d.destaque ? (
          <p>
            <Link to={`/admin/figurinhas/${d.destaque.id}`} className="font-semibold">{d.destaque.nome}</Link> · <b>{d.destaque.desconto}%</b> de desconto nos pacotes deste álbum.
          </p>
        ) : (
          <p className="text-ink-soft">Nenhum álbum em destaque esta semana.</p>
        )}
      </Cartao>
      <Cartao titulo="Álbuns">
        {d.albuns.length === 0 ? (
          <Vazio titulo="Nenhum álbum ainda" />
        ) : (
          <ul className="divide-y divide-line">
            {d.albuns.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="size-12 shrink-0 overflow-hidden rounded-lg bg-sunken">{a.coverUrl && <img src={a.coverUrl} alt="" loading="lazy" className="size-full object-cover" />}</div>
                <div className="min-w-0 flex-1 basis-56">
                  <Link to={`/admin/figurinhas/${a.id}`} className="font-semibold hover:underline">{a.name}</Link>
                  <p className="text-[0.8rem] text-ink-soft">
                    {a.total} figurinhas · completaram: {a.completaram}
                  </p>
                  <div className="mt-1 max-w-52">
                    <RarityBar byRarity={a.byRarity} total={a.total} />
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {a.rascunho && <Selo tom="neutro">Rascunho</Selo>}
                  {a.alertas.map((x) => (
                    <Selo key={x} tom="aviso">{x}</Selo>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Cartao>
    </div>
  );
}
