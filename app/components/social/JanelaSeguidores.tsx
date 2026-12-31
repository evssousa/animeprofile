// Seguidores, seguindo e amigos de um perfil: folha de baixo no celular, janela no computador. A lista vem da API
// (só para quem está logado), de 30 em 30.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { X } from "lucide-react";
import { Esqueleto } from "~/components/base";
import { AvatarMoldura } from "~/components/visual/AvatarMoldura";
import { NomeVisual } from "~/components/visual/NomeVisual";
import type { AbaLista, PessoaListada } from "~/server/social/seguir.server";
import { BotaoSeguir } from "./BotaoSeguir";
import { useRelacao } from "./use-relacao";

const ABAS: { chave: AbaLista; rotulo: string }[] = [
  { chave: "seguidores", rotulo: "Seguidores" },
  { chave: "seguindo", rotulo: "Seguindo" },
  { chave: "amigos", rotulo: "Amigos" },
];

function Linha({ p, onIr }: { p: PessoaListada; onIr: () => void }) {
  const v = useRelacao(p.username, p.relacao);
  return (
    <li className="flex items-center gap-3 py-2.5">
      <Link to={`/u/${p.username}`} onClick={onIr} className="flex min-w-0 flex-1 items-center gap-3">
        <AvatarMoldura src={p.retrato} nome={p.nome} tamanho={44} moldura={p.visual?.moldura} />
        <span className="min-w-0">
          <span className="flex min-w-0 text-[0.95rem] font-bold"><NomeVisual nome={p.nome} visual={p.visual} tamanhoEmblema={15} /></span>
          <span className="block truncate text-[0.72rem] text-ink-soft">@{p.username}</span>
        </span>
      </Link>
      <BotaoSeguir v={v} username={p.username} nome={p.nome} compacto />
    </li>
  );
}

export function JanelaSeguidores({ username, nome, abaInicial, logado, onFechar }: { username: string; nome: string; abaInicial: AbaLista; logado: boolean; onFechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [aba, setAba] = useState<AbaLista>(abaInicial);
  const [pagina, setPagina] = useState(0);
  const [lista, setLista] = useState<{ aba: AbaLista; pessoas: PessoaListada[]; mais: boolean } | null>(null);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    ref.current?.showModal();
  }, []);
  useEffect(() => {
    if (!logado) return;
    let vivo = true;
    setErro(false);
    fetch(`/api/perfil/${encodeURIComponent(username)}/seguidores?aba=${aba}&pagina=${pagina}`, { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: { pessoas: PessoaListada[]; mais: boolean }) => vivo && setLista((antes) => ({ aba, mais: j.mais, pessoas: pagina > 0 && antes?.aba === aba ? [...antes.pessoas, ...j.pessoas] : j.pessoas })))
      .catch(() => vivo && setErro(true));
    return () => {
      vivo = false;
    };
  }, [username, aba, pagina, logado]);

  const daAba = lista?.aba === aba ? lista : null;
  return (
    <dialog
      ref={ref}
      onClose={onFechar}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
      aria-label={`${ABAS.find((a) => a.chave === aba)!.rotulo} de ${nome}`}
      className="mx-auto mt-auto mb-0 w-full max-w-none rounded-t-3xl border border-line bg-surface p-0 text-ink shadow-card backdrop:bg-black/60 sm:my-auto sm:w-[30rem] sm:rounded-3xl"
    >
      <div className="flex max-h-[85dvh] flex-col">
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
          <h2 className="min-w-0 truncate font-display text-lg font-bold">{nome}</h2>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Fechar" className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-sunken">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div role="tablist" className="mx-5 flex gap-1 rounded-full border border-line p-1">
          {ABAS.map((a) => (
            <button
              key={a.chave}
              type="button"
              role="tab"
              aria-selected={a.chave === aba}
              onClick={() => {
                setAba(a.chave);
                setPagina(0);
                setLista(null);
              }}
              className={`min-h-9 flex-1 rounded-full text-[0.82rem] font-semibold ${a.chave === aba ? "bg-gradient-brand text-white shadow-glow" : "text-ink-soft hover:text-ink"}`}
            >
              {a.rotulo}
            </button>
          ))}
        </div>
        <div className="relative min-h-64 overflow-y-auto px-5 py-3">
          {!logado ? (
            <p className="py-10 text-center text-sm text-ink-soft">
              <Link to={`/login?redirect=${encodeURIComponent(`/u/${username}`)}`} className="font-semibold text-link hover:underline">Entre</Link> para ver quem segue quem.
            </p>
          ) : erro ? (
            <p role="alert" className="py-10 text-center text-sm text-brand dark:text-glow">Não deu para carregar. Feche e tente de novo.</p>
          ) : !daAba ? (
            <div className="space-y-3 py-1">
              {Array.from({ length: 6 }, (_, i) => <Esqueleto key={i} className="h-11" />)}
            </div>
          ) : daAba.pessoas.length === 0 ? (
            <p className="py-10 text-center text-sm text-ink-soft">Ninguém aqui ainda.</p>
          ) : (
            <>
              <ul className="divide-y divide-line">
                {daAba.pessoas.map((p) => <Linha key={p.username} p={p} onIr={() => ref.current?.close()} />)}
              </ul>
              {daAba.mais && (
                <button type="button" onClick={() => setPagina((n) => n + 1)} className="mt-3 h-10 w-full rounded-full border border-line text-sm font-semibold hover:bg-sunken">
                  Carregar mais
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
