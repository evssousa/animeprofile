// O Quarto Otaku no Meu Perfil (docs/plano-quarto-otaku-social.md): cartão na Visão geral (foto do quarto, rosto do boneco
// e interações rápidas, como o Buddypoke no Orkut) e a aba Quarto (foto grande, entrar no 3D, curtir, todas as interações e
// mais quartos). Página cacheável: quem vê é lido no navegador.
import { Link } from "react-router";
import { Box, Heart, Paintbrush, Sofa } from "lucide-react";
import { CARTAO, Eyebrow, Vazio } from "~/components/base";
import { CEU } from "~/components/mundo/Palco";
import type { CartaoQuarto as Cartao, QuartoNoPerfil } from "~/server/mundo/social.server";
import { Rosto, useMeuQuarto } from "./apoio";
import { CartaoQuarto } from "./CartaoQuarto";
import { BotaoCurtir, PainelInteragir } from "./PainelInteragir";

type Props = { q: QuartoNoPerfil; nome: string; username: string; dono: boolean };

function Foto({ q, nome, grande = false }: { q: QuartoNoPerfil; nome: string; grande?: boolean }) {
  return (
    <div className={`relative overflow-hidden ${grande ? "aspect-[16/10] rounded-3xl border border-line shadow-card" : "aspect-[16/10]"}`} style={{ background: CEU }}>
      {q.foto ? (
        <img src={q.foto} alt={`Quarto de ${nome}`} loading="lazy" className="size-full object-contain" />
      ) : (
        <div className={`grid size-full place-items-center ${grande ? "" : "pb-14"}`}>
          <div className="text-center text-white/75">
            <Rosto url={q.retrato} nome={nome} tamanho={grande ? "size-24" : "size-12"} className="mx-auto ring-4 ring-white/20" />
            <p className="mt-1.5 text-[0.8rem]">{q.visitavel ? "Quarto ainda sem foto" : "Quarto fechado para visitas"}</p>
          </div>
        </div>
      )}
      {q.visitavel && (
        <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[0.72rem] font-bold text-white backdrop-blur">
          <Heart className="size-3.5 fill-current text-[#ff5c8a]" aria-hidden /> {q.curtidas}
        </span>
      )}
    </div>
  );
}

/** Cartão da Visão geral. */
export function CartaoQuartoNoPerfil({ q, nome, username, dono }: Props) {
  return (
    <section aria-labelledby="h-quarto-perfil" className={`${CARTAO} overflow-hidden`}>
      <div className="relative">
        <Foto q={q} nome={nome} />
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-black/75 to-transparent px-4 pt-10 pb-3 text-white">
          {q.foto && <Rosto url={q.retrato} nome={nome} tamanho="size-9" />}
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-[0.2em] text-glow uppercase">Quarto Otaku</p>
            <h2 id="h-quarto-perfil" className="truncate font-display font-bold">
              Quarto de {nome}
            </h2>
          </div>
        </div>
      </div>
      <div className="p-4">
        {dono ? (
          <div className="flex flex-wrap gap-2">
            <Link to="/quarto/decorar" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-gradient-brand px-4 text-[0.82rem] font-bold text-white shadow-glow">
              <Paintbrush className="size-4" aria-hidden /> Decorar
            </Link>
            <Link to="/quarto" className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line px-4 text-[0.82rem] font-semibold hover:bg-sunken">
              <Sofa className="size-4" aria-hidden /> Meu Quarto Otaku
            </Link>
          </div>
        ) : (
          <PainelInteragir dono={{ nome, username, boneco: q.boneco }} rapido />
        )}
        {q.visitavel && !dono && (
          <Link to={`/u/${username}/quarto`} className="mt-3 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-line text-[0.82rem] font-semibold hover:bg-sunken">
            <Box className="size-4" aria-hidden /> Visitar o quarto em 3D
          </Link>
        )}
      </div>
    </section>
  );
}

/** Aba Quarto do perfil. */
export function AbaQuarto({ q, nome, username, dono, mais }: Props & { mais: Cartao[] }) {
  const eu = useMeuQuarto(dono ? null : username);
  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="relative">
          <Foto q={q} nome={nome} grande />
          {q.visitavel && (
            <Link
              to={`/u/${username}/quarto`}
              className="absolute bottom-4 left-1/2 inline-flex h-11 -translate-x-1/2 items-center gap-2 rounded-full bg-white px-5 text-[0.88rem] font-bold text-[#1c1414] shadow-xl transition hover:scale-105 motion-reduce:hover:scale-100"
            >
              <Box className="size-4" aria-hidden /> Entrar no quarto em 3D
            </Link>
          )}
        </div>
        <aside className={`${CARTAO} flex flex-col gap-4 p-5`}>
          <div className="flex items-center gap-3">
            <Rosto url={q.retrato} nome={nome} tamanho="size-12" />
            <div className="min-w-0">
              <Eyebrow>Quarto Otaku</Eyebrow>
              <p className="truncate font-display text-lg font-bold">Quarto de {nome}</p>
              {q.visitavel && <p className="text-[0.75rem] text-ink-soft">{q.pecas} peças</p>}
            </div>
          </div>
          {dono ? (
            <Link to="/quarto/decorar" className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-gradient-brand text-[0.88rem] font-bold text-white shadow-glow">
              <Paintbrush className="size-4" aria-hidden /> Decorar meu quarto
            </Link>
          ) : (
            q.visitavel && eu.carregado && <BotaoCurtir key={String(eu.curtiu)} dono={username} curtidas={q.curtidas} curtiuInicial={eu.curtiu} logado={eu.logado} />
          )}
          <PainelInteragir dono={{ nome, username, boneco: q.boneco }} />
        </aside>
      </div>
      <section aria-labelledby="h-mais-quartos">
        <h2 id="h-mais-quartos" className="mb-3 font-display text-xl font-bold">
          Mais quartos para visitar
        </h2>
        {mais.length === 0 ? (
          <Vazio>Os quartos da comunidade aparecem aqui assim que tiverem foto e 5 peças.</Vazio>
        ) : (
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {mais.map((m) => (
              <CartaoQuarto key={m.username} q={m} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
