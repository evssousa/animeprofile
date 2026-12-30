// O provador da Loja: o perfil da pessoa em miniatura, com o que ela usa ou o item em prova. No computador fica parado ao lado e
// leva o botão de comprar; no celular o botão mora na bandeja presa embaixo (`Bandeja`).
import { Link } from "react-router";
import { X } from "lucide-react";
import { BOTAO_BRANCO } from "~/components/home/SeuDia";
import { Cena } from "~/components/recompensas/Bau";
import { AvatarMoldura } from "~/components/visual/AvatarMoldura";
import { CenaVisita } from "~/components/visual/CenaVisita";
import { ComentarioExemplo } from "~/components/visual/ComentarioExemplo";
import { NomeVisual } from "~/components/visual/NomeVisual";
import { TituloPerfil } from "~/components/visual/TituloPerfil";
import { ehCena } from "~/lib/visual-registro";
import { SO_POSSE } from "~/lib/loja/regras";
import { CartaoMini, ChuvaMini, type Pessoa } from "./Amostra";
import { nomeRaridade } from "./ItemVitrine";
import { ROTULO_TIPO, nf, type LinhaItem, type montarVisual } from "./tipos";

export type Visual = ReturnType<typeof montarVisual>;
export type Acoes = { aoComprar: () => void; aoUsar: () => void; aoTirar: () => void; aoSair: () => void; ocupado: boolean; /** Onde se ganha AP (null: nenhum lugar aberto). */ ganharEm: string | null; loginAberto: boolean };

function Botao({ prova, pessoa, a }: { prova: LinhaItem; pessoa: Pessoa; a: Acoes }) {
  const cls = `${BOTAO_BRANCO} shrink-0 disabled:opacity-70 max-lg:min-h-11 max-lg:px-4 max-lg:text-[0.95rem]`;
  const e = prova.estado;
  if (e === "entrar") return a.loginAberto ? <Link to="/login?redirect=/loja" className={cls}>Entrar</Link> : null;
  if (e === "cabe") return <button type="button" onClick={a.aoComprar} disabled={a.ocupado} className={cls}>Comprar</button>;
  if (e === "falta") return a.ganharEm ? <Link to={a.ganharEm} className={cls}>Ganhar AP</Link> : null;
  if (e === "tem" && SO_POSSE.includes(prova.item.tipo)) return pessoa.username ? <Link to={`/u/${pessoa.username}`} className={cls}>Abrir perfil</Link> : null;
  if (e === "tem") return <button type="button" onClick={a.aoUsar} disabled={a.ocupado} aria-busy={a.ocupado} className={cls}>{a.ocupado ? "Usando…" : "Usar"}</button>;
  if (e === "em_uso") return <button type="button" onClick={a.aoTirar} disabled={a.ocupado} aria-busy={a.ocupado} className={cls}>{a.ocupado ? "Tirando…" : "Tirar"}</button>;
  return null;
}

/** Uma linha: preço, posse ou como se consegue. */
function Situacao({ prova: { item, estado, preco, falta }, curta = false }: { prova: LinhaItem; curta?: boolean }) {
  if (estado === "em_uso") return <>Você está usando</>;
  if (estado === "tem") return <>{item.tipo === "cartao" ? "Seu: escolha ao compartilhar" : "Já é seu"}</>;
  if (estado === "nivel_alcancado") return <>Chega com o prêmio do nível {item.nivel}</>;
  if (item.nivel != null) return <>Prêmio do nível {item.nivel}</>;
  if (estado === "fora") return <>Fora da venda</>;
  if (curta && estado === "falta") return <>Faltam {nf.format(falta)} AP</>;
  return <b className="font-display text-base text-[#ffd976] tabular-nums">{nf.format(preco)} AP</b>;
}

export function Espelho({ pessoa, visual, prova, acoes, logado }: { pessoa: Pessoa; visual: Visual; prova: LinhaItem | null; acoes: Acoes; logado: boolean }) {
  const cartao = prova?.item.tipo === "cartao" ? prova.item.visual.chave : undefined;
  const item = prova?.item;
  return (
    <Cena aria-label={prova ? `Provando ${prova.item.nome}` : "Seu visual"} className="-mx-4 !rounded-none px-4 pt-4.5 pb-3.5 [--raio-y:34%] sm:-mx-8 lg:sticky lg:top-[calc(var(--altura-topo,64px)+16px)] lg:mx-0 lg:!rounded-[28px] lg:px-5.5 lg:pt-6.5 lg:pb-5">
      {cartao ? (
        <div className="mx-auto w-[236px] rounded-[18px] shadow-[0_22px_50px_rgb(0_0_0/0.42)]">
          <CartaoMini chave={cartao} pessoa={pessoa} grande />
        </div>
      ) : (
        <div className="relative mx-auto max-w-[400px] overflow-hidden rounded-3xl bg-surface text-ink shadow-[0_22px_50px_rgb(0_0_0/0.42)]">
          <div data-cena>
          <div className={`h-[84px] lg:h-26 ${pessoa.capa ? "bg-sunken" : "bg-[linear-gradient(120deg,#7d2a4a,#3a2740_60%,#1d2747)]"}`}>{pessoa.capa && <img src={pessoa.capa} alt="" className="size-full object-cover" />}</div>
          <div className="px-4.5 pb-4.5">
            <div data-foto-perfil className={`w-fit ${visual.moldura ? "-mt-[62px]" : "-mt-[46px] ml-1"}`}>
              <AvatarMoldura src={pessoa.avatar} nome={pessoa.nome} tamanho={88} moldura={visual.moldura} fotoClassName={visual.moldura ? "" : "ring-4 ring-surface"} />
            </div>
            <div className={visual.moldura ? "" : "mt-3"}>
              <NomeVisual nome={pessoa.nome} visual={visual} className="font-display text-2xl leading-tight font-bold" tamanhoEmblema={20} />
              {pessoa.username && <p className="truncate text-sm text-ink-soft">@{pessoa.username}</p>}
              {visual.titulo && <TituloPerfil {...visual.titulo} className="mt-2" />}
            </div>
            <div className="mt-3 px-3 lg:mt-4">
              <ComentarioExemplo avatar={pessoa.avatar} nome={pessoa.nome} visual={visual} estilo={visual.comentario} />
            </div>
          </div>
          </div>
          {ehCena(visual.visita?.chave) ? <CenaVisita key={visual.visita.chave} chave={visual.visita.chave} onde="caixa" /> : visual.visita && <ChuvaMini chave={visual.visita.chave} queda={460} />}
        </div>
      )}
      {prova && item ? (
        <div className="mx-auto mt-4 hidden max-w-[400px] lg:block">
          <div className="flex items-center justify-between gap-3.5">
            <div className="min-w-0 text-sm text-[#ffdcd2]">
              <h2 className="font-display text-[1.3rem] leading-tight font-bold text-white">{item.nome}</h2>
              <p>{item.tipo === "moldura" ? item.sub : ROTULO_TIPO[item.tipo]}{item.raridade ? `, ${nomeRaridade(item.raridade).toLowerCase()}` : ""}</p>
              <p><Situacao prova={prova} /></p>
            </div>
            <Botao prova={prova} pessoa={pessoa} a={acoes} />
          </div>
          {prova.estado === "falta" && (
            <div className="mt-3 text-sm text-[#ffdcd2]">
              <span aria-hidden className="mb-1.5 block h-2 overflow-hidden rounded-full bg-black/35">
                <span className="block h-full rounded-full bg-[linear-gradient(90deg,#ff8f2e,#ffcf5c)]" style={{ width: `${Math.max(2, (100 * (prova.preco - prova.falta)) / prova.preco)}%` }} />
              </span>
              Faltam {nf.format(prova.falta)} AP
            </div>
          )}
          <p className="mt-3 text-center">
            <button type="button" onClick={acoes.aoSair} className="min-h-9 rounded-full bg-white/15 px-4 text-sm font-semibold hover:bg-white/25">{logado ? "Voltar ao meu visual" : "Parar de provar"}</button>
          </p>
        </div>
      ) : (
        <p className="mt-3 text-center text-sm text-[#ffdcd2]">{logado ? "É assim que os outros veem você" : "Toque em um item para provar"}</p>
      )}
    </Cena>
  );
}

/** Celular: o item em prova preso acima do menu de baixo, com o preço e a ação. Sem prova, mostra o aviso da última compra. */
export function Bandeja({ pessoa, visual, prova, acoes, aviso }: { pessoa: Pessoa; visual: Visual; prova: LinhaItem | null; acoes: Acoes; aviso: string | null }) {
  if (!prova && !aviso) return null;
  return (
    <div role="status" className="fixed inset-x-2 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-[35] mx-auto flex max-w-lg animate-[ap-pop_180ms_ease-out] items-center gap-3 rounded-[22px] bg-[#1b1214] p-2.5 pl-4 text-white shadow-[0_14px_40px_rgb(0_0_0/0.55),0_0_0_1px_rgb(255_255_255/0.12)] motion-reduce:animate-none lg:hidden deitado:bottom-[calc(3.25rem+env(safe-area-inset-bottom))]">
      {prova ? (
        <>
          <span className="max-[359px]:hidden"><AvatarMoldura src={pessoa.avatar} nome={pessoa.nome} tamanho={40} moldura={visual.moldura} /></span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display font-bold">{prova.item.nome}</p>
            <p className="truncate text-[0.82rem] text-[#ffdcd2]"><Situacao prova={prova} curta /></p>
          </div>
          <Botao prova={prova} pessoa={pessoa} a={acoes} />
          <button type="button" onClick={acoes.aoSair} aria-label="Parar de provar" className="-mx-1 grid h-11 w-8 shrink-0 place-items-center text-[#d8c4c0]"><X className="size-5" aria-hidden /></button>
        </>
      ) : (
        <p className="py-1.5 pr-2 text-sm">{aviso}</p>
      )}
    </div>
  );
}
