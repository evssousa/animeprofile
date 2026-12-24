// Janela "Cartão para compartilhar": escolhe o formato e o modelo que a pessoa tem, mostra a prévia e baixa o PNG ou abre a folha de
// compartilhar do aparelho. A imagem é desenhada aqui no navegador (`desenharCartao`), sem custo no servidor.
import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Share2, X } from "lucide-react";
import { BOTAO_SECUNDARIO } from "~/components/base";
import { FORMATOS, desenharCartao, type DadosCartao, type FormatoCartao } from "~/lib/cartao-canvas";
import { MODELOS_CARTAO, ehModeloCartao, type ChaveCartao } from "~/lib/visual-registro";
import type { PerfilPublico } from "~/server/perfil/perfil.server";
import type { VisualConta } from "~/server/loja/visual.server";

const carregar = (src: string) =>
  new Promise<HTMLImageElement | null>((ok) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => ok(img);
    img.onerror = () => ok(null);
    img.src = src;
  });

export function CartaoCompartilhar({ aberto, onFechar, p, visual }: { aberto: boolean; onFechar: () => void; p: PerfilPublico; visual?: VisualConta | null }) {
  const ref = useRef<HTMLDialogElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const [modelos, setModelos] = useState<ChaveCartao[]>(["simples"]);
  const [modelo, setModelo] = useState<ChaveCartao>("simples");
  const [formato, setFormato] = useState<FormatoCartao>("feed");
  const [aviso, setAviso] = useState("");
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) {
      setAviso("");
      d.showModal();
      fetch("/api/eu/cartao", { credentials: "same-origin" })
        .then((r) => (r.ok ? r.json() : null))
        .then((j: { modelos?: string[] } | null) => j?.modelos && setModelos(j.modelos.filter(ehModeloCartao)))
        .catch(() => {});
    }
    if (!aberto && d.open) d.close();
  }, [aberto]);

  const pintar = useCallback(async () => {
    const c = tela.current;
    if (!c) return;
    setPronto(false);
    const [avatar, capa, moldura] = await Promise.all([p.avatar ? carregar(p.avatar) : null, p.capa ? carregar(p.capa) : null, visual?.moldura ? carregar(visual.moldura.imagem) : null]);
    try {
      await Promise.all([document.fonts.load('800 40px "Outfit"'), document.fonts.load('500 40px "Inter"')]);
    } catch {
      /* sem fontes: cai na do sistema */
    }
    const { w, h } = FORMATOS[formato];
    c.width = w;
    c.height = h;
    const dados: DadosCartao = {
      nome: p.nome, username: p.username, nivel: p.nivel, url: `animeprofile.com.br/u/${p.username}`,
      avatar, capa, moldura: moldura && visual?.moldura ? { img: moldura, encaixe: visual.moldura.encaixe } : null,
      cor: visual?.cor ?? null,
    };
    const ctx = c.getContext("2d");
    if (ctx) desenharCartao(ctx, dados, modelo, formato);
    setPronto(true);
  }, [p, visual, formato, modelo]);

  useEffect(() => {
    if (aberto) void pintar();
  }, [aberto, pintar]);

  const gerar = () =>
    new Promise<Blob | null>((ok) => {
      try {
        tela.current?.toBlob((b) => ok(b), "image/png");
      } catch {
        ok(null); // canvas "sujo" por imagem de outro endereço
      }
    });

  async function baixar() {
    const b = await gerar();
    if (!b) return setAviso("Não deu para gerar a imagem.");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = `animeprofile-${p.username}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  async function compartilhar() {
    const b = await gerar();
    if (!b) return setAviso("Não deu para gerar a imagem.");
    const arquivo = new File([b], `animeprofile-${p.username}.png`, { type: "image/png" });
    try {
      if (navigator.canShare?.({ files: [arquivo] })) await navigator.share({ files: [arquivo], title: p.nome });
      else await baixar();
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") setAviso("Não deu para compartilhar.");
    }
  }

  const compartilhavel = typeof navigator !== "undefined" && typeof navigator.canShare === "function";
  return (
    <dialog ref={ref} onClose={onFechar} aria-labelledby="cartao-titulo" className="m-auto max-h-[calc(100dvh-2rem)] w-[min(30rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-line bg-surface p-5 text-ink backdrop:bg-black/60">
      <div className="flex items-start justify-between gap-3">
        <h2 id="cartao-titulo" className="text-[1.1rem] font-extrabold">Cartão para compartilhar</h2>
        <button type="button" onClick={onFechar} aria-label="Fechar" className="grid size-9 place-items-center rounded-full hover:bg-sunken">
          <X className="size-4" aria-hidden />
        </button>
      </div>
      <fieldset className="mt-3">
        <legend className="text-[0.8rem] font-bold text-ink-soft">Formato</legend>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {(Object.keys(FORMATOS) as FormatoCartao[]).map((f) => (
            <button key={f} type="button" onClick={() => setFormato(f)} aria-pressed={formato === f} className={`min-h-11 rounded-full border px-4 text-[0.85rem] font-semibold ${formato === f ? "border-brand bg-brand-soft text-brand dark:text-glow" : "border-line hover:bg-sunken"}`}>
              {FORMATOS[f].rotulo}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-3">
        <legend className="text-[0.8rem] font-bold text-ink-soft">Modelo</legend>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {modelos.map((m) => (
            <button key={m} type="button" onClick={() => setModelo(m)} aria-pressed={modelo === m} className={`min-h-11 rounded-full border px-4 text-[0.85rem] font-semibold ${modelo === m ? "border-brand bg-brand-soft text-brand dark:text-glow" : "border-line hover:bg-sunken"}`}>
              {MODELOS_CARTAO[m].nome}
            </button>
          ))}
        </div>
        {modelos.length === 1 && <p className="mt-1.5 text-[0.8rem] text-ink-soft">Mais modelos na Loja, na área Conta.</p>}
      </fieldset>
      <div className="mt-4 grid place-items-center rounded-xl bg-sunken p-3">
        <canvas ref={tela} role="img" aria-label={`Prévia do cartão de @${p.username}`} className={`max-h-[46dvh] w-auto max-w-full rounded-lg shadow-md ${pronto ? "" : "opacity-40"}`} />
      </div>
      {aviso && (
        <p role="alert" className="mt-2 text-[0.85rem] text-brand dark:text-glow">
          {aviso}
        </p>
      )}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={baixar} disabled={!pronto} className={`${BOTAO_SECUNDARIO} inline-flex min-h-11 items-center gap-2 px-4`}>
          <Download className="size-4" aria-hidden /> Baixar imagem
        </button>
        {compartilhavel && (
          <button type="button" onClick={compartilhar} disabled={!pronto} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-5 text-[0.9rem] font-bold text-brand-ink disabled:opacity-50">
            <Share2 className="size-4" aria-hidden /> Compartilhar
          </button>
        )}
      </div>
    </dialog>
  );
}
