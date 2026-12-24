// Janela "Quem tem": lista os donos (30 por vez), dá por @ e tira com confirmação.
import { useEffect, useState } from "react";
import { useFetcher, useRevalidator } from "react-router";
import { Botao, Confirmar, Janela, Selo, Vazio } from "~/components/admin/ui";
import type { TipoItem } from "~/server/admin/loja-donos.server";

type Lista = Awaited<ReturnType<typeof import("~/server/admin/loja-donos.server").donosDe>>;
type Resposta = { ok: boolean; msg?: string; erro?: string };
const dia = (s: string) => new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date(`${s.replace(" ", "T")}Z`));

export function JanelaDonos({ tipo, id, nome, onFechar }: { tipo: TipoItem; id: string; nome: string; onFechar: () => void }) {
  const lista = useFetcher<Lista>();
  const acao = useFetcher<Resposta>();
  const tela = useRevalidator();
  const [pagina, setPagina] = useState(1);
  const [donos, setDonos] = useState<Lista["donos"]>([]);
  const [arroba, setArroba] = useState("");
  const [tirar, setTirar] = useState<string | null>(null);
  const carregar = (p: number) => {
    setPagina(p);
    lista.load(`/admin/cosmeticos/donos?tipo=${tipo}&id=${encodeURIComponent(id)}&p=${p}`);
  };
  useEffect(() => {
    carregar(1);
  }, [tipo, id]);
  useEffect(() => {
    if (lista.data) setDonos((antes) => (pagina === 1 ? lista.data!.donos : [...antes, ...lista.data!.donos]));
  }, [lista.data]);
  useEffect(() => {
    if (acao.state !== "idle" || !acao.data?.ok) return;
    setArroba("");
    carregar(1);
    void tela.revalidate();
  }, [acao.state, acao.data]);
  const enviar = (intent: "dar" | "tirar", quem: string) => acao.submit({ intent, tipo, id, arroba: quem }, { method: "post", action: "/admin/cosmeticos/donos" });
  const ocupado = acao.state !== "idle";
  return (
    <Janela aberta titulo={`Quem tem “${nome}”`} onFechar={onFechar}>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (arroba.trim()) enviar("dar", arroba);
        }}
      >
        <input value={arroba} onChange={(e) => setArroba(e.target.value)} placeholder="@usuário" aria-label="Usuário que vai receber" autoCapitalize="none" className="h-10 min-w-0 flex-1 rounded-full border border-line bg-surface px-4 text-[0.9rem] max-sm:text-base" />
        <Botao type="submit" variante="primario" ocupado={ocupado} disabled={!arroba.trim()}>
          Dar
        </Botao>
      </form>
      {!ocupado && acao.data && (
        <p role="status" className={`mt-2 text-[0.85rem] ${acao.data.ok ? "text-ok" : "text-brand dark:text-glow"}`}>
          {acao.data.ok ? acao.data.msg : acao.data.erro}
        </p>
      )}
      <ul className="mt-4 divide-y divide-line">
        {donos.map((d, i) => (
          <li key={d.username ?? i} className="flex items-center gap-3 py-2">
            {d.foto ? <img src={d.foto} alt="" loading="lazy" className="size-9 rounded-full object-cover" /> : <span aria-hidden className="grid size-9 place-items-center rounded-full bg-brand font-display font-bold text-brand-ink">{d.nome.charAt(0).toUpperCase()}</span>}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.9rem] font-semibold">
                {d.nome} {d.usando && <Selo tom="ok">usando</Selo>}
              </p>
              <p className="truncate text-[0.8rem] text-ink-soft">
                {d.username ? `@${d.username}` : "sem @"}
                {d.desde && ` · desde ${dia(d.desde)}`}
                {d.preco > 0 && ` · pagou ${d.preco.toLocaleString("pt-BR")}`}
              </p>
            </div>
            {d.username && (
              <Botao variante="fantasma" disabled={ocupado} onClick={() => setTirar(d.username)}>
                Tirar
              </Botao>
            )}
          </li>
        ))}
      </ul>
      {!donos.length && (lista.state === "idle" && lista.data ? <Vazio titulo="Ninguém tem ainda." /> : <p className="py-6 text-center text-[0.85rem] text-ink-soft">Carregando…</p>)}
      {lista.data?.mais && (
        <Botao className="mt-3 w-full" ocupado={lista.state !== "idle"} onClick={() => carregar(pagina + 1)}>
          Carregar mais
        </Botao>
      )}
      <Confirmar aberto={tirar !== null} titulo="Tirar o item?" texto={`Tirar “${nome}” de @${tirar}? Se estiver usando, volta ao padrão.`} botao="Tirar" onCancelar={() => setTirar(null)} onConfirmar={() => (tirar && enviar("tirar", tirar), setTirar(null))} />
    </Janela>
  );
}
