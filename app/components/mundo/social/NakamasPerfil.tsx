// Cartão "Nakamas" no perfil: até 3 laços no nível máximo, escolhidos pelo dono.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Flame, Loader2, Star, X } from "lucide-react";
import { CARTAO } from "~/components/base";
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
          <ul className="divide-y divide-line overflow-y-auto">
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

export function NakamasPerfil({ nakamas, retratoDono, nomeDono, dono }: { nakamas: Nakama[]; retratoDono: string | null; nomeDono: string; dono: boolean }) {
  const [lista, setLista] = useState(nakamas);
  const [escolhendo, setEscolhendo] = useState(false);
  useEffect(() => setLista(nakamas), [nakamas]);
  if (!dono && !lista.length) return null;
  return (
    <section aria-labelledby="h-nakamas" className={`${CARTAO} p-4`}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="h-nakamas" className="font-display text-lg font-bold">Nakamas</h2>
        {dono && <button type="button" onClick={() => setEscolhendo(true)} className="h-8 rounded-full border border-line px-3 text-[0.75rem] font-bold hover:bg-sunken">Escolher</button>}
      </div>
      {lista.length === 0 ? (
        <p className="mt-2 text-[0.82rem] text-ink-soft">Seus Nakamas aparecem aqui.</p>
      ) : (
        <ul className="mt-2 divide-y divide-line">
          {lista.map((n) => (
            <li key={n.username}>
              <Link to={`/u/${n.username}`} className="flex items-center gap-3 py-2.5">
                <span className="flex shrink-0 -space-x-2" aria-hidden>
                  <Rosto url={retratoDono} nome={nomeDono} tamanho="size-9" />
                  <Rosto url={n.retrato} nome={n.nome} tamanho="size-9" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[0.88rem] font-bold">{n.nome}</span>
                  <span className="flex flex-wrap items-center gap-x-2 text-[0.72rem] text-ink-soft">
                    <span className="inline-flex items-center gap-0.5 text-[#e0a800]" aria-label={`${n.estrelas} estrelas`}>
                      Nakama
                      {Array.from({ length: n.estrelas }, (_, i) => <Star key={i} className="size-3 fill-current" aria-hidden />)}
                    </span>
                    {n.recorde > 0 && <span className="inline-flex items-center gap-0.5"><Flame className="size-3" aria-hidden /> recorde de {n.recorde} dias</span>}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {escolhendo && <Escolher onSalvo={setLista} onFechar={() => setEscolhendo(false)} />}
    </section>
  );
}
