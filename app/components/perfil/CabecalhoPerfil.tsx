// Topo do perfil: a capa com o boneco em pé na borda e, fora da imagem, a foto com o nível, o nome, a bio, os números e as ações.
import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router";
import { Crown } from "lucide-react";
import type { PerfilPublico } from "~/server/perfil/perfil.server";
import { AvatarMoldura } from "~/components/visual/AvatarMoldura";
import { TituloPerfil } from "~/components/visual/TituloPerfil";
import { NomeVisual } from "~/components/visual/NomeVisual";
import type { VisualConta } from "~/server/loja/visual.server";
import { IconeRede } from "./IconeRede";

const fmt = new Intl.NumberFormat("pt-BR");

/** Botão redondo ou comprido da linha de ações (neutro, sem contorno). */
export const ACAO = "inline-flex h-[46px] items-center justify-center gap-2 rounded-full bg-sunken px-5 font-semibold whitespace-nowrap hover:text-link";
export const ACAO_REDONDA = "grid size-[46px] shrink-0 place-items-center rounded-full bg-sunken hover:text-link";

/** O que o topo usa do perfil (o Editar perfil monta com o que está no formulário). */
export type DadosTopo = Pick<PerfilPublico, "username" | "nome" | "bio" | "avatar" | "capa" | "nivel" | "premium" | "redes">;
type Numeros = Pick<PerfilPublico, "seguidores" | "seguindo" | "figurinhas">;

/** No computador o nome fica sempre em uma linha: a letra diminui conforme a largura estimada do nome (em `em`) e dos emblemas. */
function caberNaLinha(nome: string, visual?: VisualConta | null): CSSProperties {
  const letras = [...nome].reduce((n, l) => n + (/[\p{Lu}mw@%&]/u.test(l) ? 0.72 : /[\x20-\u024f]/.test(l) ? 0.52 : 1.05), 0.2);
  const emblemas = (visual?.emblema ? 1 : 0) + (visual?.especiais.length ?? 0);
  return { ["--letras" as string]: letras.toFixed(2), ["--emblemas" as string]: `${emblemas ? emblemas * 38 + 8 : 0}px` } as CSSProperties;
}

type Props = {
  p: DadosTopo & Partial<Numeros>; totalPosts: number; visual?: VisualConta | null;
  /** Foto do boneco de corpo inteiro (null: não aparece). */
  boneco: string | null;
  /** Tocar no boneco (abre a aba Quarto). */
  aoTocarBoneco?: () => void;
  acoes: ReactNode; sobreCapa?: ReactNode; chipRelacao?: ReactNode; emComum?: ReactNode;
  /** false quando o sistema está fechado (some o número correspondente). */
  figurinhas?: boolean; blog?: boolean;
  aoVerLista?: (aba: "seguidores" | "seguindo") => void; aoVerAlbuns?: () => void;
  /** Editar perfil: o nome vira texto (a página já tem título) e os números somem. */
  previa?: boolean;
  /** Botão preso à foto (trocar foto). */
  naFoto?: ReactNode;
};

export function CabecalhoPerfil({ p, totalPosts, visual, boneco, aoTocarBoneco, acoes, sobreCapa, chipRelacao, emComum, figurinhas = true, blog = true, aoVerLista, aoVerAlbuns, previa = false, naFoto }: Props) {
  const numeros: { rotulo: string; valor: number; ir?: () => void; to?: string }[] = previa ? [] : [
    { rotulo: p.seguidores === 1 ? "seguidor" : "seguidores", valor: p.seguidores ?? 0, ir: aoVerLista && (() => aoVerLista("seguidores")) },
    { rotulo: "seguindo", valor: p.seguindo ?? 0, ir: aoVerLista && (() => aoVerLista("seguindo")) },
    ...(figurinhas && p.figurinhas ? [{ rotulo: p.figurinhas.total === 1 ? "figurinha" : "figurinhas", valor: p.figurinhas.total, ir: p.figurinhas.total > 0 ? aoVerAlbuns : undefined }] : []),
    ...(blog && totalPosts > 0 ? [{ rotulo: "posts", valor: totalPosts, to: `/blog/u/${p.username}` }] : []),
  ];
  // O selo fica preso à foto (dentro do AvatarMoldura quando há moldura), senão a folga da moldura o empurrava para baixo.
  const selo = <span className="absolute -bottom-[9px] left-1/2 z-20 -translate-x-1/2 rounded-full border-[3px] border-paper bg-ink px-[11px] py-[2px] text-xs font-bold whitespace-nowrap text-paper lg:px-3.5 lg:py-[3px] lg:text-sm">Nível {p.nivel}</span>;
  const imagem = boneco && <img src={boneco} alt="" className="boneco-topo h-full w-auto object-contain" />;
  const ondeBoneco = "absolute right-3.5 -bottom-3 z-[2] block h-[168px] max-[359px]:h-[148px] lg:right-16 lg:-bottom-4 lg:h-64";
  const Nome = previa ? "p" : "h1";
  const Caixa = previa ? "div" : "header";
  return (
    <Caixa>
      <div className="relative -mx-4 h-[196px] sm:-mx-8 lg:mx-0 lg:h-[300px]">
        <div className={`absolute inset-0 overflow-hidden lg:rounded-[30px] ${p.capa ? "bg-sunken" : "cena !rounded-none lg:!rounded-[30px] [--raio-x:76%] [--raio-y:60%]"}`}>
          {p.capa && <img src={p.capa} alt="" className="size-full object-cover" />}
        </div>
        {sobreCapa}
        {imagem && (aoTocarBoneco ? <button type="button" onClick={aoTocarBoneco} aria-label={`Boneco de ${p.nome}: ver o quarto`} className={ondeBoneco}>{imagem}</button> : <span className={ondeBoneco}>{imagem}</span>)}
      </div>
      <div className="relative grid grid-cols-1 gap-3.5 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-start lg:gap-x-7 lg:gap-y-0 lg:px-8">
        <div data-foto-perfil className="relative z-[1] -mt-[76px] w-fit lg:row-span-4 lg:-mt-[86px]">
          {visual?.moldura ? (
            <>
              <span className="lg:hidden"><AvatarMoldura src={p.avatar} nome={p.nome} tamanho={108} moldura={visual.moldura} fotoClassName="ring-4 ring-paper" selo={selo} /></span>
              <span className="hidden lg:inline-block"><AvatarMoldura src={p.avatar} nome={p.nome} tamanho={168} moldura={visual.moldura} fotoClassName="ring-[6px] ring-paper" selo={selo} /></span>
            </>
          ) : (
            <div className="relative size-[108px] lg:size-[168px]">
              {p.avatar ? (
                <img data-foto src={p.avatar} alt="" className="size-full rounded-full border-4 border-paper bg-sunken object-cover lg:border-[6px]" />
              ) : (
                <span data-foto aria-hidden className="grid size-full place-items-center rounded-full border-4 border-paper bg-gradient-brand font-display text-[2.75rem] font-bold lg:border-[6px] lg:text-[4.25rem]">{p.nome[0]?.toUpperCase()}</span>
              )}
              {selo}
            </div>
          )}
          {naFoto}
        </div>
        {/* No computador os botões ficam à direita do nome; se os dois não couberem na linha, descem para baixo dele. No celular, vão para o fim. */}
        <div className="contents lg:@container lg:flex lg:flex-wrap lg:items-start lg:justify-between lg:gap-x-7">
        <div className="max-w-full min-w-0 lg:pt-4.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <Nome className="min-w-0 font-display text-[2rem] leading-[1.05] font-bold [overflow-wrap:anywhere] max-[359px]:text-[1.75rem] lg:text-[clamp(1.25rem,calc((100cqi_-_var(--emblemas))/var(--letras)),2.75rem)]" style={caberNaLinha(p.nome, visual)}>
              {visual && (visual.cor || visual.emblema || visual.especiais.length) ? <NomeVisual nome={p.nome} visual={visual} tamanhoEmblema={24} quebrar /> : p.nome}
            </Nome>
            {visual?.titulo && <TituloPerfil {...visual.titulo} />}
            {p.premium && (
              <span className="inline-flex items-center gap-1 rounded-full bg-warn-soft px-2.5 py-1 text-[0.78rem] font-bold text-warn">
                <Crown className="size-3.5" aria-hidden /> Premium
              </span>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-soft">
            <span className="[overflow-wrap:anywhere]">@{p.username}</span>
            {chipRelacao}
            {p.redes.length > 0 && (
              <ul className="-ml-1 flex flex-wrap gap-0.5" aria-label="Redes">
                {p.redes.map((r) => {
                  const caixa = "grid size-8 place-items-center rounded-full";
                  return (
                    <li key={r.rede}>
                      {r.url ? (
                        <a href={r.url} target="_blank" rel="nofollow ugc noopener noreferrer" aria-label={`${r.nome} de @${p.username}: ${r.usuario}`} title={`${r.nome}: ${r.usuario}`} className={`${caixa} hover:bg-sunken hover:text-ink`}>
                          <IconeRede rede={r.rede} />
                        </a>
                      ) : (
                        <span role="img" aria-label={`${r.nome}: ${r.usuario}`} title={`${r.nome}: ${r.usuario}`} className={caixa}>
                          <IconeRede rede={r.rede} />
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
        <div className="flex gap-2 max-lg:order-last lg:pt-4.5">{acoes}</div>
        </div>
        {/* Em linha própria: a largura dos botões não quebra a bio. */}
        {p.bio && <p className="-mt-1 max-w-[72ch] text-pretty whitespace-pre-line [overflow-wrap:anywhere] lg:col-start-2 lg:mt-3.5 lg:text-[1.06rem]">{p.bio}</p>}
        {numeros.length > 0 && <dl className="flex flex-wrap gap-x-5.5 gap-y-1.5 max-[359px]:gap-x-3 lg:col-start-2 lg:mt-4 lg:gap-x-7.5">
          {numeros.map((n) => {
            const c = (
              <>
                <dd className="mr-1.5 inline font-display text-[1.2rem] max-[359px]:mr-1 max-[359px]:text-lg font-bold text-ink tabular-nums lg:text-[1.44rem]">{fmt.format(n.valor)}</dd>
                <dt className="inline text-ink-soft max-[359px]:text-[0.82rem]">{n.rotulo}</dt>
              </>
            );
            return <div key={n.rotulo}>{n.ir ? <button type="button" onClick={n.ir} className="min-h-[30px] hover:underline">{c}</button> : n.to ? <Link to={n.to} className="inline-block min-h-[30px] hover:underline">{c}</Link> : c}</div>;
          })}
        </dl>}
        {emComum && <div className="lg:col-start-2 lg:mt-3.5">{emComum}</div>}
      </div>
    </Caixa>
  );
}
