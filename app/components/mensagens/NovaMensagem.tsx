// Janela "Nova mensagem": os amigos (conversa recente primeiro) e, ao digitar, outras pessoas.
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Link } from "react-router";
import { Janela } from "~/components/feed/CaixaPublicar";
import { AvatarMoldura } from "~/components/visual/AvatarMoldura";
import type { PessoaBusca } from "~/lib/mensagens";

export function NovaMensagem({ onFechar }: { onFechar: () => void }) {
  const [q, setQ] = useState("");
  const [lista, setLista] = useState<PessoaBusca[] | null>(null);
  const [falhou, setFalhou] = useState(false);
  useEffect(() => {
    const ctl = new AbortController();
    const t = setTimeout(
      () => {
        fetch(`/api/mensagens?pessoas=${encodeURIComponent(q.trim())}`, { signal: ctl.signal, credentials: "same-origin" })
          .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
          .then((j: { pessoas: PessoaBusca[] }) => (setLista(j.pessoas), setFalhou(false)))
          .catch(() => !ctl.signal.aborted && setFalhou(true));
      },
      q ? 250 : 0,
    );
    return () => (clearTimeout(t), ctl.abort());
  }, [q]);

  return (
    <Janela titulo="Nova mensagem" onFechar={onFechar}>
      <label className="relative mt-3 block shrink-0">
        <span className="sr-only">Buscar pelo nome ou @</span>
        <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar pelo nome ou @" className="h-12 w-full rounded-full border border-line bg-paper pr-4 pl-11 text-base focus:border-ink-soft focus:outline-none" />
      </label>
      <div className="mt-2 min-h-48 overflow-y-auto">
        {falhou && <p role="alert" className="py-4 text-center text-sm font-semibold text-link">Sem conexão. Tente de novo.</p>}
        <ul>
          {lista?.map((p) => (
            <li key={p.username}>
              <Link to={`/mensagens/com/${p.username}`} onClick={onFechar} className="flex min-h-[60px] items-center gap-3 rounded-2xl px-2 py-1.5 hover-soft">
                <AvatarMoldura src={p.avatar} nome={p.nome} tamanho={40} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{p.nome}</span>
                  <span className="block truncate text-sm text-ink-soft">@{p.username}{p.amigo ? " · vocês se seguem" : ""}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {lista?.length === 0 && !falhou && (
          <p className="px-2 py-4 text-center text-sm text-ink-soft text-pretty">
            {q.trim().length >= 2 ? "Ninguém encontrado com esse nome." : <>Amigos são pessoas que se seguem. Digite um nome ou <Link to="/busca" onClick={onFechar} className="font-semibold text-link underline">encontre pessoas</Link>.</>}
          </p>
        )}
      </div>
    </Janela>
  );
}
