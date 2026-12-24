// Cartão de um item da Loja: prévia que se toca para provar, nome, preço e o botão do estado.
import { BOTAO_SECUNDARIO, CARTAO, Selo } from "~/components/base";
import { AvatarMoldura } from "~/components/visual/AvatarMoldura";
import { FormaParticula } from "~/components/visual/EfeitoVisita";
import { EmblemaNick } from "~/components/visual/EmblemaNick";
import { ComentarioExemplo } from "~/components/visual/ComentarioExemplo";
import { TituloPerfil } from "~/components/visual/TituloPerfil";
import { NomeVisual } from "~/components/visual/NomeVisual";
import { estiloCor } from "~/lib/visual";
import { ehModeloCartao, ehVisita, MODELOS_CARTAO, VISITAS } from "~/lib/visual-registro";
import { SO_POSSE, type ItemLoja } from "~/lib/loja/regras";
import { Link } from "react-router";
import { montarVisual, nf, type LinhaItem } from "./tipos";

const RARIDADE = { raro: ["Raro", "bg-info-soft text-info"], epico: ["Épico", "bg-brand-soft text-brand dark:text-glow"], lendario: ["Lendário", "bg-coin-soft text-coin"] } as const;

function Previa({ item, avatar, nome }: { item: ItemLoja; avatar?: string | null; nome: string }) {
  if (item.tipo === "moldura") return <AvatarMoldura src={avatar} nome={nome} tamanho={64} moldura={montarVisual([item], { moldura: item.id, cor: null, emblema: null, especiais: [] }, [], null).moldura} />;
  if (item.tipo === "cartao" && ehModeloCartao(item.visual.chave)) {
    const k = item.visual.chave;
    const miolo = { manga: "border-4 border-black bg-white text-black", neon: "border-2 border-pink-400 bg-[#120428] text-pink-300 shadow-[0_0_14px_#f472b6]", poster: "border border-white/20 bg-gradient-to-b from-neutral-500 to-black text-white", simples: "border border-line bg-[#0d0d0d] text-white" }[k];
    return (
      <span className={`flex h-24 w-[4.5rem] flex-col items-center justify-end gap-1 rounded-md p-1.5 ${miolo}`} aria-hidden>
        <span className="size-7 rounded-full bg-current opacity-70" />
        <span className="text-[0.7rem] font-extrabold">{MODELOS_CARTAO[k].nome}</span>
      </span>
    );
  }
  if (item.tipo === "comentario" && item.visual.chave && item.visual.tom) {
    return <ComentarioExemplo avatar={avatar} nome={nome} estilo={{ forma: item.visual.chave, cor: item.visual.tom, corClara: item.visual.corClara ?? null }} texto="Esse episódio foi incrível!" />;
  }
  if (item.tipo === "titulo" && item.visual.chave) {
    return (
      <span className="flex flex-col items-center gap-1.5">
        <span className="text-sm font-bold">{nome}</span>
        <TituloPerfil texto={item.nome} tom={item.visual.chave} raro={item.categoria === "especial"} />
      </span>
    );
  }
  if (item.tipo === "visita" && ehVisita(item.visual.chave)) {
    const k = item.visual.chave;
    return (
      <span className="flex flex-col items-center gap-2">
        <span className="flex items-end gap-2.5" aria-hidden>
          {[0, 1, 2, 3, 4].map((i) => <FormaParticula key={i} chave={k} i={i} className={i % 2 ? "translate-y-2 rotate-45" : "-rotate-12"} />)}
        </span>
        <span className="text-xs font-semibold text-ink-soft">{VISITAS[k].nome}</span>
      </span>
    );
  }
  if (item.tipo === "cor" && item.visual.cor) {
    const c = estiloCor(item.visual.cor, item.visual.corClara);
    return (
      <span className={`px-2 text-center font-display text-xl font-bold break-words sm:text-2xl ${c.className}`} style={c.style}>
        {nome}
      </span>
    );
  }
  return (
    <span className="flex flex-col items-center gap-2">
      <EmblemaNick icone={item.visual.icone ?? ""} tom={item.visual.tom} nome={item.nome} tamanho={28} animado={item.visual.animado} />
      <NomeVisual nome={nome} visual={{ emblema: { icone: item.visual.icone ?? "", tom: item.visual.tom ?? null, nome: item.nome, animado: item.visual.animado } }} className="text-xs font-bold" tamanhoEmblema={12} />
    </span>
  );
}

export function CartaoItem({ linha, avatar, nome, provando, desconto, comprado, aoProvar, aoComprar, aoUsar, aoTirar, ocupado, loginAberto }: {
  linha: LinhaItem; avatar?: string | null; nome: string; provando: boolean; desconto: number; comprado: boolean;
  aoProvar: () => void; aoComprar: () => void; aoUsar: () => void; aoTirar: () => void; ocupado: boolean; loginAberto: boolean;
}) {
  const { item, estado, preco } = linha;
  const r = item.raridade ? RARIDADE[item.raridade] : null;
  const cheio = item.promo && preco < item.preco ? item.preco : null;
  return (
    <li className={`${CARTAO} flex flex-col p-3 transition-colors duration-150 motion-reduce:transition-none sm:p-4 ${estado === "em_uso" ? "ring-2 ring-ok/60" : ""}`}>
      <button type="button" onClick={aoProvar} aria-pressed={provando} aria-label={`Provar ${item.nome}`} className={`relative grid h-28 place-items-center rounded-xl bg-sunken hover:bg-line/40 sm:h-32 ${provando ? "ring-2 ring-brand/50" : ""}`}>
        {provando && <span className="absolute top-2 left-2 text-[11px] font-bold tracking-wide text-brand uppercase dark:text-glow">Provando</span>}
        <Previa item={item} avatar={avatar} nome={nome} />
      </button>
      <div className="mt-3">
        <p className="line-clamp-1 text-sm font-semibold">{item.nome}</p>
        <p className="line-clamp-1 text-xs text-ink-soft">{item.sub}</p>
        {r && <Selo className={`mt-1.5 ${r[1]}`}>{r[0]}</Selo>}
      </div>
      <div className="mt-auto flex items-end justify-between gap-2 pt-3">
        {estado === "cabe" || estado === "falta" || estado === "entrar" ? (
          <div className="min-w-0">
            {cheio && <p className="text-xs text-ink-soft line-through">{nf.format(cheio)}</p>}
            <p className="font-display text-base font-bold whitespace-nowrap text-coin tabular-nums max-[359px]:text-[0.85rem]">
              {nf.format(preco)} <span className="text-xs">AP</span>
            </p>
            {desconto > 0 && <p className="text-[11px] text-ink-soft">com Premium −{desconto}%</p>}
          </div>
        ) : estado === "nivel_bloqueado" || estado === "nivel_alcancado" ? (
          <p className="text-xs text-ink-soft">{estado === "nivel_bloqueado" ? `Prêmio do nível ${item.nivel}` : `Chega com a recompensa do nível ${item.nivel}`}</p>
        ) : comprado && item.moeda === "rubis" ? (
          <p className="text-xs text-ink-soft">Comprado no site antigo</p>
        ) : (
          <span />
        )}
        {estado === "cabe" && (
          <button type="button" onClick={aoComprar} disabled={ocupado} className={`${BOTAO_SECUNDARIO} min-h-11 px-4 py-2`}>
            Comprar
          </button>
        )}
        {estado === "falta" && <p className="text-right text-xs font-semibold text-warn">Faltam {nf.format(linha.falta)} AP</p>}
        {estado === "entrar" && loginAberto && (
          <Link to="/login?redirect=/loja" className="min-h-11 content-center text-sm font-semibold text-link">
            Entrar
          </Link>
        )}
        {estado === "tem" && SO_POSSE.includes(item.tipo) && <Selo className="bg-ok-soft text-ok">Comprado</Selo>}
        {estado === "tem" && !SO_POSSE.includes(item.tipo) && (
          <button type="button" onClick={aoUsar} disabled={ocupado} aria-busy={ocupado} className={`${BOTAO_SECUNDARIO} min-h-11 px-4 py-2`}>
            {ocupado ? "Usando…" : "Usar"}
          </button>
        )}
        {estado === "em_uso" && (
          <span className="flex items-center gap-2">
            <Selo className="bg-ok-soft text-ok animate-[ap-pop_150ms_ease-out] motion-reduce:animate-none">Em uso</Selo>
            <button type="button" onClick={aoTirar} disabled={ocupado} className="min-h-11 text-xs font-semibold text-link">
              Tirar
            </button>
          </span>
        )}
      </div>
    </li>
  );
}
