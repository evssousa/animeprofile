// Um álbum no painel (/admin/figurinhas/:id): dados e publicação do álbum, envio de figurinhas e a edição de cada uma.
import { useEffect, useRef, useState } from "react";
import { Form, Link, data, redirect, useFetcher, useNavigation, useRevalidator, useSubmit } from "react-router";
import { Pencil, Rocket } from "lucide-react";
import type { Route } from "./+types/figurinhas-album";
import { BotaoImagem, CamposAlbum, EnvioFigurinhas } from "~/components/admin/FigurinhasEnvio";
import { PosicaoFigurinha } from "~/components/admin/PosicaoFigurinha";
import { Aviso, Botao, Cabecalho, Cartao, Confirmar, Janela, Selo, Vazio } from "~/components/admin/ui";
import { Carta } from "~/components/Carta";
import { adminMeta } from "~/lib/admin-meta";
import { mover } from "~/lib/figurinhas-ordem";
import { RARITIES, RARITY_LABEL, albumPath } from "~/lib/stickers";
import { requireAdmin } from "~/server/auth/viewer.server";
import { alternarSorteio, editarFigurinha, figurinhasDoAlbum, ordenarFigurinhas } from "~/server/stickers/admin-figurinhas.server";
import { editarAlbum, excluirFigurinha, excluirRascunho, publicarAlbum, registrarAcaoFigurinhas } from "~/server/stickers/figurinhas-criar.server";

export const meta = () => adminMeta("Álbum de figurinhas");

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireAdmin(request);
  const r = await figurinhasDoAlbum(params.id);
  if (!r) throw data(null, { status: 404 });
  return r;
}

export async function action({ request, params }: Route.ActionArgs) {
  await requireAdmin(request);
  const f = await request.formData();
  const id = String(f.get("id") ?? "");
  const intent = String(f.get("intent") ?? "");
  const log = (acao: string) => registrarAcaoFigurinhas(acao, { album: params.id, ...(id ? { sticker: id } : {}) });
  const feito = async (r: { ok: true } | { ok: false; erro: string }, acao: string) => {
    if (r.ok) await log(acao);
    return { erro: r.ok ? null : r.erro };
  };
  if (intent === "sorteio") {
    const ativo = f.get("ativo") === "1";
    await alternarSorteio(id, ativo);
    await log(ativo ? "figurinha_no_sorteio" : "figurinha_fora_do_sorteio");
  } else if (intent === "editar") {
    await editarFigurinha(id, { rarity: String(f.get("rarity") ?? ""), name: String(f.get("name") ?? "") });
    await log("figurinha_editada");
  } else if (intent === "excluir") {
    if (!(await excluirFigurinha(id))) return { erro: "Alguém já tem esta figurinha: tire do sorteio em vez de excluir." };
    await log("figurinha_excluida");
  } else if (intent === "ordenar") {
    return feito(await ordenarFigurinhas(params.id, String(f.get("ids") ?? "").split(",").filter(Boolean)), "figurinhas_ordenadas");
  } else if (intent === "album") {
    return feito(await editarAlbum(params.id, { nome: String(f.get("nome") ?? ""), descricao: String(f.get("descricao") ?? ""), anilist: String(f.get("anilist") ?? "") }), "album_editado");
  } else if (intent === "publicar") {
    return feito(await publicarAlbum(params.id), "album_publicado");
  } else if (intent === "excluir_rascunho") {
    const r = await feito(await excluirRascunho(params.id), "album_excluido");
    return r.erro ? r : redirect("/admin/figurinhas");
  }
  return { erro: null };
}

/** A ordem muda na hora na tela e é salva em seguida, um pedido de cada vez: vários cliques seguidos viram só a ordem final. */
function useOrdem<T extends { id: string }>(salvas: T[]) {
  const envio = useFetcher<typeof action>();
  const [ids, setIds] = useState<string[] | null>(null);
  const enviada = useRef("");
  const respondeu = useRef(false);
  const atual = salvas.map((s) => s.id).join(",");
  const lugar = new Map(ids?.map((id, i) => [id, i]));
  const lista = ids ? [...salvas].sort((a, b) => (lugar.get(a.id) ?? Infinity) - (lugar.get(b.id) ?? Infinity) || 0) : salvas;
  const querida = lista.map((s) => s.id).join(",");
  const parado = envio.state === "idle";
  const erro = parado ? envio.data?.erro : null;
  useEffect(() => {
    if (!parado) respondeu.current = true;
    if (!ids || !parado) return;
    // Já salva, ou recusada: volta a valer a ordem do banco.
    if (querida === atual || querida === enviada.current) {
      if (querida === atual || respondeu.current) {
        enviada.current = "";
        setIds(null);
      }
      return;
    }
    enviada.current = querida;
    respondeu.current = false;
    void envio.submit({ intent: "ordenar", ids: querida }, { method: "post" });
  }, [ids, parado, querida, atual, envio]);
  return { lista, salvando: !parado || !!ids, erro, mover: (de: number, para: number) => setIds(mover(lista, de, para).map((s) => s.id)) };
}

export default function AlbumAdmin({ loaderData: d, actionData }: Route.ComponentProps) {
  const ocupado = useNavigation().state !== "idle";
  const rev = useRevalidator();
  const submit = useSubmit();
  const [editando, setEditando] = useState(false);
  const [confirmar, setConfirmar] = useState<{ intent: "publicar" | "excluir_rascunho" | "excluir"; id?: string; nome?: string } | null>(null);
  const atualizar = () => void rev.revalidate();
  const n = d.figurinhas.length;
  const ordem = useOrdem(d.figurinhas);
  return (
    <div className="space-y-5">
      <Cabecalho
        titulo={d.album.name}
        desc={
          <>
            <Link to="/admin/figurinhas" className="underline">Voltar para Figurinhas</Link>
            {!d.album.draft && <> · <Link to={albumPath(d.album.slug)} className="underline">Ver no site</Link></>}
          </>
        }
        acoes={
          <>
            <Botao icone={Pencil} onClick={() => setEditando(true)}>Editar álbum</Botao>
            {d.album.draft && <Botao variante="primario" icone={Rocket} disabled={n === 0} onClick={() => setConfirmar({ intent: "publicar" })}>Publicar</Botao>}
          </>
        }
      />
      {actionData?.erro && <Aviso tom="erro">{actionData.erro}</Aviso>}
      {d.album.draft && <Aviso tom="info">Rascunho: só você vê. {n === 0 ? "Envie as figurinhas para poder publicar." : "Ao publicar, o álbum aparece no site e as figurinhas entram no sorteio."}</Aviso>}
      <Janela aberta={editando} titulo="Editar álbum" onFechar={() => setEditando(false)}>
        <Form method="post" className="space-y-4" onSubmit={() => setEditando(false)}>
          <input type="hidden" name="intent" value="album" />
          <CamposAlbum nome={d.album.name} descricao={d.album.description} anilist={d.album.anilist_id} />
          <div className="flex justify-end">
            <Botao type="submit" variante="primario" ocupado={ocupado}>Salvar</Botao>
          </div>
        </Form>
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4">
          {d.album.cover_url && <img src={d.album.cover_url} alt="Capa atual" className="h-20 w-[60px] rounded-lg object-cover" />}
          <BotaoImagem rotulo={d.album.cover_url ? "Trocar capa" : "Enviar capa"} tipo="capa" alvo={d.album.id} onFeito={atualizar} />
          {!d.album.cover_url && <p className="text-[0.8rem] text-ink-soft">Sem capa, o site usa a primeira figurinha.</p>}
          {d.album.draft && (
            <Botao
              variante="perigo"
              className="ml-auto"
              onClick={() => {
                setEditando(false);
                setConfirmar({ intent: "excluir_rascunho" });
              }}
            >
              Excluir rascunho
            </Botao>
          )}
        </div>
      </Janela>
      <Confirmar
        aberto={!!confirmar}
        titulo={confirmar?.intent === "publicar" ? "Publicar este álbum?" : confirmar?.intent === "excluir" ? "Excluir esta figurinha?" : "Excluir este rascunho?"}
        texto={
          confirmar?.intent === "publicar"
            ? `“${d.album.name}” aparece no site e ${n === 1 ? "a figurinha entra" : `as ${n} figurinhas entram`} no sorteio.`
            : confirmar?.intent === "excluir"
              ? `“${confirmar.nome}” sai do álbum e os números das seguintes mudam.`
              : `“${d.album.name}” e as figurinhas dele são apagados.`
        }
        botao={confirmar?.intent === "publicar" ? "Publicar" : "Excluir"}
        tom={confirmar?.intent === "publicar" ? "primario" : "perigo"}
        onCancelar={() => setConfirmar(null)}
        onConfirmar={() => {
          if (confirmar) void submit({ intent: confirmar.intent, id: confirmar.id ?? "" }, { method: "post" });
          setConfirmar(null);
        }}
      />
      <Cartao titulo="Adicionar figurinhas">
        <EnvioFigurinhas albumId={d.album.id} anime={d.album.name} rascunho={d.album.draft} proximo={n + 1} onFeito={atualizar} />
      </Cartao>
      <Cartao titulo={`Figurinhas (${n})`}>
        {n === 0 && <Vazio titulo="Nenhuma figurinha ainda" />}
        {n > 1 && (
          <p className="mb-3 text-[0.9rem] text-ink-soft">
            Para mudar a ordem, use as setas ou digite o número: as outras se ajustam e a ordem salva sozinha. <span role="status" className="font-semibold">{ordem.salvando ? "Salvando a ordem…" : ""}</span>
          </p>
        )}
        {ordem.erro && <div className="mb-3"><Aviso tom="erro">{ordem.erro}</Aviso></div>}
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ordem.lista.map((s, i) => (
            <li key={s.id} className="flex gap-3 rounded-xl border border-line p-3">
              <div className="w-20 shrink-0">
                <Carta raridade={s.rarity} nome={s.name ?? `Figurinha ${i + 1}`} numero={i + 1} src={s.thumb} />
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                {n > 1 && <PosicaoFigurinha numero={i + 1} ultimo={n} nome={s.name ?? `Figurinha ${i + 1}`} onMudar={(para) => ordem.mover(i, para - 1)} />}
                <Form method="post" className="space-y-2" key={`${s.name}|${s.rarity}`}>
                  <input type="hidden" name="intent" value="editar" />
                  <input type="hidden" name="id" value={s.id} />
                  <input name="name" defaultValue={s.name ?? ""} placeholder={`Figurinha ${i + 1}`} aria-label="Nome" className="h-10 w-full rounded-lg border border-line bg-surface px-2 text-[0.9rem] max-sm:text-base" />
                  <div className="flex gap-2">
                    <select name="rarity" defaultValue={s.rarity} aria-label="Raridade" className="h-10 min-w-0 flex-1 rounded-lg border border-line bg-surface px-2 text-[0.9rem] max-sm:text-base">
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
                  {!d.album.draft && (
                  <Form method="post">
                    <input type="hidden" name="intent" value="sorteio" />
                    <input type="hidden" name="id" value={s.id} />
                    <input type="hidden" name="ativo" value={s.active ? "0" : "1"} />
                    <button type="submit" aria-pressed={s.active} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-3 font-semibold hover:bg-sunken">
                      {s.active ? <Selo tom="ok">No sorteio</Selo> : <Selo tom="neutro">Fora do sorteio</Selo>}
                    </button>
                  </Form>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <BotaoImagem rotulo="Trocar imagem" tipo="trocar" alvo={s.id} onFeito={atualizar} />
                  {s.donos === 0 && (
                    <button type="button" onClick={() => setConfirmar({ intent: "excluir", id: s.id, nome: s.name ?? `Figurinha ${i + 1}` })} className="min-h-9 rounded-full px-3 text-[0.8rem] font-semibold text-brand hover:bg-brand-soft dark:text-glow">
                      Excluir
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Cartao>
    </div>
  );
}
