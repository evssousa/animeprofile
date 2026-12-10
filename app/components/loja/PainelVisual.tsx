// "Seu visual": a pessoa com o que usa (ou com o item em prova), e os 3 encaixes. Computador: lateral fixa. Celular: uma linha.
import { useState } from "react";
import { Link } from "react-router";
import { BOTAO_SECUNDARIO, CARTAO } from "~/components/base";
import { EfeitoVisita } from "~/components/visual/EfeitoVisita";
import { AvatarMoldura } from "~/components/visual/AvatarMoldura";
import { ComentarioExemplo } from "~/components/visual/ComentarioExemplo";
import { TituloPerfil } from "~/components/visual/TituloPerfil";
import { NomeVisual } from "~/components/visual/NomeVisual";
import { SO_POSSE, type TipoLoja } from "~/lib/loja/regras";
import type { EstadoLoja } from "~/server/loja/loja.server";
import { ROTULO_TIPO, nf, type LinhaItem, type montarVisual } from "./tipos";

type Visual = ReturnType<typeof montarVisual>;

export function PainelVisual({ avatar, nome, username, visual, usando, prova, aoVoltar, aoComprar, aoUsar, aoTirar, ocupado, logado, checkinVisivel }: {
  avatar?: string | null; nome: string; username?: string | null; visual: Visual; usando: [TipoLoja, string][];
  prova: LinhaItem | null; aoVoltar: () => void; aoComprar: () => void; aoUsar: () => void; aoTirar: (t: TipoLoja) => void; ocupado: boolean; logado: boolean; checkinVisivel: boolean;
  equipado?: EstadoLoja["equipado"];
}) {
  const [repetir, setRepetir] = useState(0);
  const acao = prova ? (
    prova.estado === "cabe" ? (
      <button type="button" onClick={aoComprar} disabled={ocupado} className={`${BOTAO_SECUNDARIO} w-full`}>
        Comprar por {nf.format(prova.preco)} AP
      </button>
    ) : prova.estado === "tem" && SO_POSSE.includes(prova.item.tipo) ? (
      <p className="text-sm font-semibold text-ok">{prova.item.tipo === "cartao" ? "Comprado: escolha este modelo ao gerar o cartão" : "Comprado"}</p>
    ) : prova.estado === "tem" ? (
      <button type="button" onClick={aoUsar} disabled={ocupado} className={`${BOTAO_SECUNDARIO} w-full`}>
        Usar
      </button>
    ) : prova.estado === "falta" ? (
      <p className="text-sm font-semibold text-warn">Faltam {nf.format(prova.falta)} AP</p>
    ) : prova.estado === "em_uso" ? (
      <p className="text-sm font-semibold text-ok">Você já usa este item</p>
    ) : prova.estado === "entrar" ? (
      <Link to="/login?redirect=/loja" className="text-sm font-semibold text-link">
        Entre para comprar
      </Link>
    ) : (
      <p className="text-sm text-ink-soft">Este item não está à venda.</p>
    )
  ) : null;
  const linhas = usando.slice(0, 8);
  return (
    <aside aria-label="Seu visual" className={`${CARTAO} p-5 lg:sticky lg:top-[calc(var(--altura-topo,64px)+16px)]`}>
      {prova?.item.tipo === "visita" && visual.visita && <EfeitoVisita key={`${prova.item.id}:${repetir}`} chave={visual.visita.chave} />}
      <p className={`text-[11px] font-bold tracking-[0.18em] uppercase ${prova ? "text-brand dark:text-glow" : "text-ink-soft"}`}>{prova ? "Provando" : "Seu visual"}</p>
      <div className="mt-3 flex items-center gap-3 lg:flex-col lg:text-center">
        <AvatarMoldura src={avatar} nome={nome} tamanho={logado ? 64 : 64} moldura={visual.moldura} className="lg:hidden" />
        <span className="hidden lg:block">
          <AvatarMoldura src={avatar} nome={nome} tamanho={104} moldura={visual.moldura} />
        </span>
        <div className="min-w-0">
          <NomeVisual nome={nome} visual={visual} className="font-display text-xl font-bold" tamanhoEmblema={20} />
          {visual.titulo && <TituloPerfil {...visual.titulo} className="mt-1" />}
          {username && <p className="text-sm text-ink-soft">@{username}</p>}
        </div>
      </div>
      {visual.comentario && (
        <div className="mt-4 rounded-xl bg-sunken px-3 py-3">
          <ComentarioExemplo avatar={avatar} nome={nome} visual={visual} estilo={visual.comentario} />
        </div>
      )}
      {prova ? (
        <div className="mt-4 border-t border-line pt-3">
          <p className="text-sm font-semibold">{prova.item.nome}</p>
          <p className="text-xs text-ink-soft">{ROTULO_TIPO[prova.item.tipo]}</p>
          <div className="mt-3">{acao}</div>
          {prova.item.tipo === "visita" && (
            <button type="button" onClick={() => setRepetir((n) => n + 1)} className="mt-2 min-h-11 text-sm font-semibold text-link">
              Ver o efeito de novo
            </button>
          )}
          <button type="button" onClick={aoVoltar} className="mt-2 min-h-11 text-sm font-semibold text-link">
            Voltar ao meu visual
          </button>
        </div>
      ) : (
        logado && (
          <div className="mt-4 hidden border-t border-line text-sm lg:block">
            {linhas.length ? (
              <ul className="divide-y divide-line">
                {linhas.map(([t, nomeItem]) => (
                  <li key={t} className="flex min-h-11 items-center justify-between gap-2 py-1">
                    <span className="text-ink-soft">{ROTULO_TIPO[t]}</span>
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="truncate font-semibold">{nomeItem}</span>
                      <button type="button" onClick={() => aoTirar(t)} disabled={ocupado} className="min-h-11 text-xs font-semibold text-link">
                        Tirar
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="pt-3 text-ink-soft">Você ainda não usa nada. Toque numa prévia para provar.</p>
            )}
            {usando.length > 0 && (
              <Link to="?ver=meus" preventScrollReset className="inline-flex min-h-11 items-center font-semibold text-link">
                Ver tudo em Meus itens
              </Link>
            )}
          </div>
        )
      )}
      <p className="mt-4 hidden border-t border-line pt-3 text-xs text-ink-soft lg:block">
        Ganhe AP Coins no {checkinVisivel ? <Link to="/check-in" className="font-semibold text-link">check-in diário</Link> : "check-in diário"} e subindo de nível.
      </p>
    </aside>
  );
}
