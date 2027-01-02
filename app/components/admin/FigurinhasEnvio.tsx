// Painel Figurinhas: campos do álbum e envio de várias figurinhas de uma vez, já vendo cada uma como sai no site.
import { useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { Aviso, Botao } from "~/components/admin/ui";
import { CAMPO, Campo } from "~/components/admin/campos";
import { PosicaoFigurinha } from "~/components/admin/PosicaoFigurinha";
import { Carta } from "~/components/Carta";
import { emOrdemCrescente, mover, nomeDoArquivo } from "~/lib/figurinhas-ordem";
import { RARITIES, RARITY_LABEL, type Rarity } from "~/lib/stickers";

export function CamposAlbum({ nome, descricao, anilist }: { nome?: string; descricao?: string | null; anilist?: number | null }) {
  return (
    <>
      <Campo rotulo="Nome (aparece nas figurinhas)">
        <input name="nome" required minLength={2} maxLength={120} defaultValue={nome} placeholder="Jujutsu Kaisen" className={CAMPO} />
      </Campo>
      <Campo rotulo="Descrição (opcional)">
        <textarea name="descricao" rows={3} maxLength={1000} defaultValue={descricao ?? ""} className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-[0.9rem] text-ink max-sm:text-base" />
      </Campo>
      <Campo rotulo="Página do anime no site (opcional)">
        <input name="anilist" defaultValue={anilist ?? ""} placeholder="https://animeprofile.com.br/animes/113415" className={CAMPO} />
      </Campo>
    </>
  );
}

/** Manda um arquivo para o painel. Devolve a mensagem de erro, ou null se deu certo. */
async function enviarImagem(tipo: "nova" | "trocar" | "capa", alvo: string, arquivo: File, extra: Record<string, string> = {}): Promise<string | null> {
  const corpo = new FormData();
  for (const [k, v] of Object.entries({ tipo, alvo, ...extra })) corpo.set(k, v);
  corpo.set("arquivo", arquivo);
  try {
    const r = await fetch("/admin/figurinhas/envio", { method: "POST", body: corpo });
    const j = (await r.json()) as { ok?: boolean; erro?: string };
    return j.ok ? null : (j.erro ?? "Não deu para enviar.");
  } catch {
    return "Não deu para enviar. Confira a conexão.";
  }
}

export function BotaoImagem({ rotulo, tipo, alvo, onFeito }: { rotulo: string; tipo: "trocar" | "capa"; alvo: string; onFeito: () => void }) {
  const [estado, setEstado] = useState<{ ocupado: boolean; erro?: string | null }>({ ocupado: false });
  return (
    <span className="inline-grid gap-1">
      <label className="inline-flex min-h-9 cursor-pointer items-center rounded-full border border-line px-3 text-[0.8rem] font-semibold focus-within:ring-2 focus-within:ring-brand hover:bg-sunken">
        {estado.ocupado ? "Enviando…" : rotulo}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={estado.ocupado}
          className="sr-only"
          onChange={async (e) => {
            const a = e.target.files?.[0];
            e.target.value = "";
            if (!a) return;
            setEstado({ ocupado: true });
            const erro = await enviarImagem(tipo, alvo, a);
            setEstado({ ocupado: false, erro });
            if (!erro) onFeito();
          }}
        />
      </label>
      {estado.erro && <span role="alert" className="text-[0.8rem] text-brand dark:text-glow">{estado.erro}</span>}
    </span>
  );
}

type Item = { id: number; arquivo: File; url: string; nome: string; raridade: Rarity; erro?: string };

export function EnvioFigurinhas({ albumId, anime, rascunho, proximo, onFeito }: { albumId: string; anime: string; rascunho: boolean; proximo: number; onFeito: () => void }) {
  const [itens, setItens] = useState<Item[]>([]);
  const [raridade, setRaridade] = useState<Rarity>("comum");
  const [sorteio, setSorteio] = useState(true);
  const [andamento, setAndamento] = useState<{ feitos: number; total: number } | null>(null);
  const [aviso, setAviso] = useState<{ tom: "ok" | "erro"; texto: string } | null>(null);
  const seq = useRef(0);
  /** Mudou a ordem na mão: as próximas imagens entram no fim, sem reordenar tudo. */
  const naMao = useRef(false);
  const urls = useRef(new Set<string>());
  useEffect(() => {
    const abertas = urls.current;
    return () => abertas.forEach((u) => URL.revokeObjectURL(u));
  }, []);
  const mudar = (id: number, m: Partial<Item>) => setItens((l) => l.map((i) => (i.id === id ? { ...i, ...m } : i)));

  function escolher(arquivos: File[]) {
    setAviso(null);
    const novos = arquivos
      .filter((a) => a.type.startsWith("image/"))
      .map((arquivo) => {
        const url = URL.createObjectURL(arquivo);
        urls.current.add(url);
        return { id: ++seq.current, arquivo, url, nome: nomeDoArquivo(arquivo.name), raridade };
      });
    if (!itens.length) naMao.current = false;
    const crescente = (l: Item[]) => emOrdemCrescente(l, (i) => i.arquivo.name);
    setItens((l) => (naMao.current ? [...l, ...crescente(novos)] : crescente([...l, ...novos])));
  }

  async function enviar() {
    const fila = itens;
    setAviso(null);
    setAndamento({ feitos: 0, total: fila.length });
    let falhas = 0;
    // Uma por vez, na ordem da tela: é a ordem dos números no álbum.
    for (const [k, i] of fila.entries()) {
      const erro = await enviarImagem("nova", albumId, i.arquivo, { nome: i.nome, raridade: i.raridade, sorteio: sorteio ? "1" : "0" });
      if (erro) {
        falhas++;
        mudar(i.id, { erro });
      }
      setAndamento({ feitos: k + 1, total: fila.length });
      if (!erro) setItens((l) => l.filter((x) => x.id !== i.id));
    }
    setAndamento(null);
    const certas = fila.length - falhas;
    setAviso(
      falhas
        ? { tom: "erro", texto: `${certas} ${certas === 1 ? "enviada" : "enviadas"} e ${falhas} com erro. As que falharam continuam aqui para tentar de novo.` }
        : { tom: "ok", texto: `${certas} ${certas === 1 ? "figurinha enviada" : "figurinhas enviadas"}.` },
    );
    onFeito();
  }

  return (
    <div className="space-y-4">
      <p className="text-[0.9rem] text-ink-soft">Escolha uma ou várias imagens em pé (o ideal é 900×1200 px). Elas entram em ordem crescente pelo número ou nome do arquivo; use as setas ou digite o número para mudar. O nome vem do arquivo e também pode ser mudado antes de enviar.</p>
      <div className="flex flex-wrap items-end gap-3">
        <Campo rotulo="Raridade das próximas">
          <select value={raridade} onChange={(e) => setRaridade(e.target.value as Rarity)} className={CAMPO}>
            {RARITIES.map((r) => (
              <option key={r} value={r}>
                {RARITY_LABEL[r]}
              </option>
            ))}
          </select>
        </Campo>
        <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-line bg-surface px-4 text-[0.9rem] font-bold focus-within:ring-2 focus-within:ring-brand hover:bg-sunken">
          <ImagePlus className="size-4" aria-hidden /> Escolher imagens
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            disabled={!!andamento}
            className="sr-only"
            onChange={(e) => {
              const lista = [...(e.target.files ?? [])];
              e.target.value = "";
              escolher(lista);
            }}
          />
        </label>
        {!rascunho && (
          <label className="inline-flex min-h-10 items-center gap-2 text-[0.9rem]">
            <input type="checkbox" checked={sorteio} onChange={(e) => setSorteio(e.target.checked)} className="size-4" /> Já entram no sorteio
          </label>
        )}
      </div>
      {aviso && <Aviso tom={aviso.tom}>{aviso.texto}</Aviso>}
      {itens.length > 0 && (
        <>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {itens.map((i, k) => (
              <li key={i.id} className="space-y-2">
                <div className="relative">
                  <Carta raridade={i.raridade} nome={i.nome || `Figurinha ${proximo + k}`} anime={anime} numero={proximo + k} src={i.url} foil="lista" />
                  <button type="button" onClick={() => setItens((l) => l.filter((x) => x.id !== i.id))} disabled={!!andamento} aria-label={`Tirar ${i.nome || "figurinha"}`} className="absolute top-1.5 right-1.5 grid size-8 place-items-center rounded-full bg-black/70 text-white hover:bg-black">
                    <X className="size-4" aria-hidden />
                  </button>
                </div>
                <PosicaoFigurinha
                  numero={proximo + k}
                  primeiro={proximo}
                  ultimo={proximo + itens.length - 1}
                  nome={i.nome || `Figurinha ${proximo + k}`}
                  parado={!!andamento}
                  onMudar={(n) => {
                    naMao.current = true;
                    setItens((l) => mover(l, l.findIndex((x) => x.id === i.id), n - proximo));
                  }}
                />
                <input value={i.nome} maxLength={160} onChange={(e) => mudar(i.id, { nome: e.target.value })} aria-label="Nome" placeholder="Nome do personagem" className={CAMPO} />
                <select value={i.raridade} onChange={(e) => mudar(i.id, { raridade: e.target.value as Rarity })} aria-label="Raridade" className={CAMPO}>
                  {RARITIES.map((r) => (
                    <option key={r} value={r}>
                      {RARITY_LABEL[r]}
                    </option>
                  ))}
                </select>
                {i.erro && (
                  <p role="alert" className="text-[0.8rem] text-brand dark:text-glow">
                    {i.erro}
                  </p>
                )}
              </li>
            ))}
          </ul>
          <Botao variante="primario" ocupado={!!andamento} onClick={enviar}>
            {andamento ? `Enviando ${andamento.feitos} de ${andamento.total}` : `Enviar ${itens.length} ${itens.length === 1 ? "figurinha" : "figurinhas"}`}
          </Botao>
        </>
      )}
    </div>
  );
}
