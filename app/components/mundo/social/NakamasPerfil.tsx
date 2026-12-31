// Seção "Nakamas" no perfil: até 3 laços no nível máximo, escolhidos pelo dono.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { ChevronRight, Flame, Loader2, Star, X } from "lucide-react";
import { Cabecalho, LINK_SECAO } from "~/components/home/Cabecalho";
import type { Nakama } from "~/server/mundo/nakamas.server";
import { pedirQuarto, Rosto } from "./apoio";

function Escolher({ onSalvo, onFechar }: { onSalvo: (n: Nakama[]) => void; onFechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [todos, setTodos] = useState<Nakama[] | null>(null);
  const [marcados, setMarcados] = useState<string[]>([]);
  const [aviso, setAviso] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  useEffect(() => {
    ref.current?.showModal();
    fetch("/api/eu/quarto?nakamas=1", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: { todos: Nakama[]; escolhidos: string[] }) => {
        setTodos(j.todos);
        setMarcados(j.escolhidos);
      })
      .catch(() => setAviso("Não deu para carregar. Feche e tente de novo."));
  }, []);
  const salvar = async () => {
    setSalvando(true);
    const j = (await pedirQuarto({ intent: "fixar_nakamas", para: marcados.join(",") })) as { ok: boolean; erro?: string; nakamas?: Nakama[] };
    setSalvando(false);
    if (!j.ok || !j.nakamas) return setAviso(j.erro ?? "Não deu agora. Tente de novo.");
    onSalvo(j.nakamas);
    ref.current?.close();
  };
  return (
    <dialog ref={ref} onClose={onFechar} aria-labelledby="h-escolher-nakamas" className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-0 text-ink shadow-card backdrop:bg-black/60">
      <div className="flex max-h-[80dvh] flex-col gap-3 p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 id="h-escolher-nakamas" className="font-display text-lg font-bold">Escolher Nakamas (até 3)</h2>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Fechar" className="grid size-9 place-items-center rounded-full hover:bg-sunken"><X className="size-5" aria-hidden /></button>
        </div>
        {!todos ? (
          !aviso && <Loader2 className="mx-auto my-6 size-6 animate-spin text-ink-soft" aria-label="Carregando" />
        ) : todos.length === 0 ? (
          <p className="text-sm text-ink-soft">Você ainda não tem nenhum laço no nível Nakama. Continue interagindo.</p>
        ) : (
          <ul className="relative divide-y divide-line overflow-y-auto">
            {todos.map((n) => {
              const on = marcados.includes(n.username);
              return (
                <li key={n.username}>
                  <label className="flex min-h-14 items-center gap-3 py-2">
                    <input type="checkbox" checked={on} disabled={!on && marcados.length >= 3} onChange={() => setMarcados((m) => (on ? m.filter((u) => u !== n.username) : [...m, n.username]))} className="size-5 accent-[var(--brand)]" />
                    <Rosto url={n.retrato} nome={n.nome} tamanho="size-9" />
                    <span className="min-w-0 truncate text-[0.9rem] font-semibold">{n.nome}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
        {aviso && <p role="alert" className="text-sm font-semibold text-brand dark:text-glow">{aviso}</p>}
        {todos && todos.length > 0 && (
          <button type="button" onClick={salvar} disabled={salvando} className="h-11 rounded-full bg-gradient-brand font-bold text-white shadow-glow disabled:opacity-60">
            {salvando ? "Salvando…" : "Salvar"}
          </button>
        )}
      </div>
    </dialog>
  );
}

export function NakamasPerfil({ nakamas, retratoDono, nomeDono, dono, largo = false }: { nakamas: Nakama[]; retratoDono: string | null; nomeDono: string; dono: boolean; /** Sozinho na linha: lado a lado no computador. */ largo?: boolean }) {
  const [lista, setLista] = useState(nakamas);
  const [escolhendo, setEscolhendo] = useState(false);
  useEffect(() => setLista(nakamas), [nakamas]);
  if (!dono && !lista.length) return null;
  return (
    <section aria-labelledby="h-nakamas" className="min-w-0">
      <Cabecalho id="h-nakamas" titulo="Nakamas">
        {dono && <button type="button" onClick={() => setEscolhendo(true)} className={LINK_SECAO}>Escolher <ChevronRight className="size-4" aria-hidden /></button>}
      </Cabecalho>
      {lista.length === 0 ? (
        <p className="max-w-[48ch] text-ink-soft">Mostre aqui até 3 pessoas que chegaram ao nível Nakama com você. O laço sobe com as interações do boneco.</p>
      ) : (
        <ul className={`divide-y divide-line ${largo ? "lg:grid lg:grid-cols-3 lg:gap-10 lg:divide-y-0" : ""}`}>
          {lista.map((n) => (
            <li key={n.username}>
              <Link to={`/u/${n.username}`} className="group flex items-center gap-3 py-[11px]">
                <span className="flex shrink-0 -space-x-[17px]" aria-hidden>
                  <Rosto url={retratoDono} nome={nomeDono} tamanho="size-[52px]" className="border-[3px] border-paper" />
                  <Rosto url={n.retrato} nome={n.nome} tamanho="size-[52px]" className="border-[3px] border-paper" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold group-hover:underline">{n.nome}</span>
                  {n.estrelas > 0 && (
                    <span className="mt-0.5 flex text-coin" role="img" aria-label={`${n.estrelas} ${n.estrelas === 1 ? "estrela" : "estrelas"}`}>
                      {Array.from({ length: n.estrelas }, (_, i) => <Star key={i} className="size-3.5 fill-current" aria-hidden />)}
                    </span>
                  )}
                </span>
                {n.recorde > 0 && (
                  <span title="Maior sequência de dias" className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-coin tabular-nums">
                    <Flame className="size-4 fill-current" aria-hidden /> {n.recorde} {n.recorde === 1 ? "dia" : "dias"}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {escolhendo && <Escolher onSalvo={setLista} onFechar={() => setEscolhendo(false)} />}
    </section>
  );
}
