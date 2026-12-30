// Como cada tipo de item aparece na vitrine da Loja: sempre com a foto e o nome da própria pessoa.
import { AvatarMoldura } from "~/components/visual/AvatarMoldura";
import { ComentarioExemplo } from "~/components/visual/ComentarioExemplo";
import { CenaAmostra } from "~/components/visual/CenaVisita";
import { FormaParticula } from "~/components/visual/EfeitoVisita";
import { EmblemaNick } from "~/components/visual/EmblemaNick";
import { TituloPerfil } from "~/components/visual/TituloPerfil";
import { estiloCor } from "~/lib/visual";
import { ehCena, ehModeloCartao, ehQueda, type ChaveCartao } from "~/lib/visual-registro";
import type { ItemLoja } from "~/lib/loja/regras";
import { montarVisual } from "./tipos";

export type Pessoa = { nome: string; username: string | null; avatar: string | null; capa: string | null; nivel: number | null };

/** O efeito caindo dentro de uma caixa (que precisa de `relative`). */
export function ChuvaMini({ chave, total = 14, queda = 420 }: { chave: string; total?: number; queda?: number }) {
  if (!ehQueda(chave)) return null;
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
      {Array.from({ length: total }, (_, i) => (
        <FormaParticula
          key={i}
          chave={chave}
          i={i}
          className="loja-cai absolute"
          style={{
            left: `${(i * 37 + 11) % 97}%`,
            ["--queda" as string]: `${queda}px`,
            ["--dur" as string]: `${3.5 + (i % 4) * 0.5}s`,
            ["--atraso" as string]: `-${((i * 23) % 40) / 10}s`,
            ["--dx" as string]: `${((i % 5) - 2) * 18}px`,
            ["--giro" as string]: `${(i % 2 ? 1 : -1) * (180 + i * 20)}deg`,
            ["--parado" as string]: `${(i * 29 + 7) % 90}%`,
          }}
        />
      ))}
    </span>
  );
}

const CARTOES: Record<ChaveCartao, { caixa: string; foto: string }> = {
  simples: { caixa: "bg-[#0d0d0d] text-white", foto: "rounded-full" },
  manga: { caixa: "border-4 border-[#111] bg-white text-[#111] [background-image:radial-gradient(#0002_1.2px,transparent_1.6px)] [background-size:7px_7px]", foto: "rounded border-[3px] border-[#111] contrast-125 grayscale" },
  neon: { caixa: "border-2 border-[#f472b6] bg-[#120428] text-[#f9a8d4] shadow-[inset_0_0_22px_#f472b655]", foto: "rounded-full shadow-[0_0_16px_#f472b6]" },
  poster: { caixa: "bg-black text-white", foto: "" },
};

/** Miniatura do cartão para compartilhar. */
export function CartaoMini({ chave, pessoa, grande = false }: { chave: string; pessoa: Pessoa; grande?: boolean }) {
  if (!ehModeloCartao(chave)) return null;
  const c = CARTOES[chave];
  const inteira = chave === "poster";
  const letra = <span className="grid size-full place-items-center bg-brand font-display text-3xl font-bold text-brand-ink">{pessoa.nome.trim().charAt(0).toUpperCase() || "?"}</span>;
  return (
    <span className={`relative flex aspect-[3/4] w-full flex-col items-center justify-end overflow-hidden px-2 pb-3 font-display ${grande ? "rounded-[18px]" : "rounded-[14px]"} ${c.caixa}`}>
      <span className={`overflow-hidden ${inteira ? "absolute inset-0 opacity-75" : `mt-[16%] mb-auto aspect-square w-[46%] ${c.foto}`}`}>
        {pessoa.avatar ? <img src={pessoa.avatar} alt="" loading="lazy" className="size-full object-cover" /> : letra}
      </span>
      {inteira && <span aria-hidden className="absolute inset-x-0 top-[40%] bottom-0 bg-gradient-to-t from-black to-transparent" />}
      <span className={`relative max-w-full truncate font-extrabold ${grande ? "text-2xl" : "text-[0.95rem]"}`}>{pessoa.nome}</span>
      {pessoa.nivel != null && <span className={`relative font-sans font-semibold opacity-80 ${grande ? "text-sm" : "text-[11px]"}`}>Nível {pessoa.nivel}</span>}
    </span>
  );
}

/** `tocando`: a cena de visita se anima (item em prova ou na janela de compra). */
export function Amostra({ item, pessoa, tocando = false }: { item: ItemLoja; pessoa: Pessoa; tocando?: boolean }) {
  const v = item.visual;
  if (item.tipo === "moldura") {
    return (
      <span className="max-[359px]:scale-[0.82] xl:scale-[1.12]">
        <AvatarMoldura src={pessoa.avatar} nome={pessoa.nome} tamanho={60} moldura={montarVisual([item], { moldura: item.id, cor: null, emblema: null, especiais: [] }, [], null).moldura} />
      </span>
    );
  }
  if (item.tipo === "cor" && v.cor) {
    const c = estiloCor(v.cor, v.corClara);
    return <span className={`max-w-full truncate px-2 font-display text-[1.4rem] font-bold max-[359px]:text-lg ${c.className}`} style={c.style}>{pessoa.nome}</span>;
  }
  if (item.tipo === "titulo" && v.chave) return <span className="flex w-full min-w-0 justify-center px-1"><TituloPerfil texto={item.nome} tom={v.chave} raro={item.categoria === "especial"} className="py-1 max-[359px]:px-1.5 max-[359px]:text-[11px]" /></span>;
  if (item.tipo === "comentario" && v.chave && v.tom) return <span className="block w-full"><ComentarioExemplo avatar={pessoa.avatar} nome={pessoa.nome} estilo={{ forma: v.chave, cor: v.tom, corClara: v.corClara ?? null }} /></span>;
  if (item.tipo === "visita" && ehCena(v.chave)) return <CenaAmostra chave={v.chave} avatar={pessoa.avatar} nome={pessoa.nome} tocando={tocando} />;
  if (item.tipo === "visita" && v.chave) return <ChuvaMini chave={v.chave} total={16} queda={180} />;
  if (item.tipo === "cartao" && v.chave) return <CartaoMini chave={v.chave} pessoa={pessoa} />;
  return <EmblemaNick icone={v.icone ?? ""} tom={v.tom} nome={item.nome} tamanho={40} animado={v.animado} />;
}
