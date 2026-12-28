// Barra de ações do leitor no post do blog: Curtir, Salvar, Seguir o autor (ou Editar, se o post é seu) e Denunciar. Só existe no navegador
// de quem está logado (a página do post é igual para todos e fica 60 s na CDN: nada da sessão vem no HTML). docs/plano-blog-usuarios.md, 3.6.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Bookmark, Flag, Heart, PenLine, UserCheck, UserPlus } from "lucide-react";
import { useMarcador } from "~/lib/use-marcador";
import { MOTIVOS_DENUNCIA, ROTULO_DENUNCIA, type EstadoLeitor } from "~/lib/blog-regras";

const pilula = (ativo: boolean) =>
  `inline-flex h-11 items-center gap-2 rounded-full border px-4 text-[0.9rem] font-semibold transition-colors motion-reduce:transition-none ${ativo ? "border-brand/30 bg-brand-soft text-brand dark:text-glow" : "border-transparent bg-sunken hover:text-link"}`;

export function BarraAcoes({ postId, autor, postHref }: { postId: string; autor: { nome: string; slug: string }; postHref: string }) {
  const { logado } = useMarcador();
  const [estado, setEstado] = useState<EstadoLeitor | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [denunciando, setDenunciando] = useState(false);
  const [motivo, setMotivo] = useState<string>("");
  const [nota, setNota] = useState("");
  const [enviada, setEnviada] = useState(false);
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!logado) return;
    let vivo = true;
    fetch(`/api/blog/leitor?post=${encodeURIComponent(postId)}`, { credentials: "same-origin" })
      .then((r) => r.json())
      .then((j: { ok: boolean; estado?: EstadoLeitor }) => vivo && j.ok && j.estado && setEstado(j.estado))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [logado, postId]);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (denunciando && !d.open) d.showModal();
    if (!denunciando && d.open) d.close();
  }, [denunciando]);

  if (!logado || !estado) return null;

  async function enviar(f: Record<string, string>): Promise<{ ok: boolean; estado?: EstadoLeitor; erro?: string }> {
    const form = new FormData();
    form.set("post", postId);
    for (const [k, v] of Object.entries(f)) form.set(k, v);
    try {
      const r = await fetch("/api/blog/leitor", { method: "POST", body: form, credentials: "same-origin" });
      return (await r.json()) as { ok: boolean; estado?: EstadoLeitor; erro?: string };
    } catch {
      return { ok: false, erro: "Sem conexão. Tente de novo." };
    }
  }

  async function alternar(intent: "curtir" | "salvar" | "seguir", chave: "curtiu" | "salvou" | "segue") {
    if (!estado) return;
    const antes = estado;
    const ligar = !antes[chave];
    setErro(null);
    setEstado({ ...antes, [chave]: ligar, ...(intent === "curtir" ? { curtidas: antes.curtidas + (ligar ? 1 : -1) } : {}) }); // resposta imediata; volta se o servidor recusar
    const r = await enviar({ intent, ligar: ligar ? "1" : "0" });
    if (r.ok && r.estado) setEstado(r.estado);
    else {
      setEstado(antes);
      setErro(r.erro ?? "Não foi possível agora.");
    }
  }

  async function denunciar() {
    if (!motivo) {
      setErro("Escolha um motivo.");
      return;
    }
    const r = await enviar({ intent: "denunciar", motivo, nota });
    if (r.ok) {
      setEnviada(true);
      setEstado((e) => (e ? { ...e, denunciou: true } : e));
      setDenunciando(false);
      setErro(null);
    } else setErro(r.erro ?? "Não foi possível enviar.");
  }

  return (
    <div role="group" aria-label="Ações do post">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" aria-pressed={estado.curtiu} onClick={() => void alternar("curtir", "curtiu")} className={pilula(estado.curtiu)}>
          <Heart className={`size-4 ${estado.curtiu ? "fill-current" : ""}`} aria-hidden /> {estado.curtiu ? "Curtido" : "Curtir"} <span className="tabular-nums">{estado.curtidas.toLocaleString("pt-BR")}</span>
        </button>
        <button type="button" aria-pressed={estado.salvou} onClick={() => void alternar("salvar", "salvou")} className={pilula(estado.salvou)}>
          <Bookmark className={`size-4 ${estado.salvou ? "fill-current" : ""}`} aria-hidden /> {estado.salvou ? "Salvo" : "Salvar"}
        </button>
        <span className="ml-auto flex flex-wrap items-center gap-2">
          {estado.ehAutor ? (
            <Link to={`/blog/editor?id=${postId}`} className={pilula(false)}>
              <PenLine className="size-4" aria-hidden /> Editar este post
            </Link>
          ) : (
            <button type="button" aria-pressed={estado.segue} onClick={() => void alternar("seguir", "segue")} className={pilula(estado.segue)}>
              {estado.segue ? <UserCheck className="size-4" aria-hidden /> : <UserPlus className="size-4" aria-hidden />} {estado.segue ? "Seguindo" : `Seguir @${autor.slug}`}
            </button>
          )}
          {!estado.ehAutor && (
            <button type="button" disabled={estado.denunciou} onClick={() => { setEnviada(false); setErro(null); setDenunciando(true); }} className="inline-flex h-11 items-center gap-1.5 px-2 text-[0.85rem] font-semibold text-ink-soft hover:text-ink disabled:opacity-60">
              <Flag className="size-4" aria-hidden /> {estado.denunciou ? "Denunciado" : "Denunciar"}
            </button>
          )}
        </span>
      </div>
      {erro && !denunciando && <p role="alert" className="mt-2 text-[0.85rem] text-brand dark:text-glow">{erro}</p>}
      {enviada && <p role="status" className="mt-2 text-[0.85rem] text-ink-soft">Obrigado. A equipe vai olhar esta denúncia.</p>}

      <dialog ref={dialogo} onClose={() => setDenunciando(false)} aria-labelledby="den-titulo" className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-5 text-ink backdrop:bg-black/60">
        <h2 id="den-titulo" className="text-[1.1rem] font-extrabold">Denunciar este post</h2>
        <fieldset className="mt-3 flex flex-col gap-2">
          <legend className="sr-only">Motivo</legend>
          {MOTIVOS_DENUNCIA.map((m) => (
            <label key={m} className="flex min-h-11 items-center gap-2 text-[0.92rem]">
              <input type="radio" name="motivo" value={m} checked={motivo === m} onChange={() => setMotivo(m)} className="size-4" /> {ROTULO_DENUNCIA[m]}
            </label>
          ))}
        </fieldset>
        <label className="mt-3 block text-[0.85rem] font-bold">
          Quer explicar? (opcional)
          <textarea value={nota} onChange={(e) => setNota(e.target.value)} maxLength={300} rows={3} className="mt-1 w-full rounded-[10px] border border-line bg-surface p-3 text-base font-normal focus:border-ink-soft focus:outline-none sm:text-[0.9rem]" />
        </label>
        {erro && <p role="alert" className="mt-2 text-[0.85rem] text-brand dark:text-glow">{erro}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={() => setDenunciando(false)} className="h-11 rounded-full border border-line px-4 font-bold hover:bg-sunken">Cancelar</button>
          <button type="button" onClick={() => void denunciar()} className="h-11 rounded-full bg-brand px-4 font-bold text-brand-ink hover:brightness-110">Enviar denúncia</button>
        </div>
        <span className="sr-only">{postHref}</span>
      </dialog>
    </div>
  );
}
