// "Salvar" numa notícia ou artigo. Só existe no navegador de quem está logado (a página é igual para todos e fica no cache da CDN).
import { useEffect, useState } from "react";
import { Bookmark } from "lucide-react";
import { useMarcador } from "~/lib/use-marcador";
import { useSistemas } from "~/components/layout/UserMenu";

export function BotaoSalvar({ postId }: { postId: string }) {
  const { logado } = useMarcador();
  const aberto = useSistemas()("salvos").visivel;
  const [salvo, setSalvo] = useState<boolean | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    if (!logado || !aberto) return;
    let vivo = true;
    fetch(`/api/salvar?post=${encodeURIComponent(postId)}`, { credentials: "same-origin" })
      .then((r) => r.json())
      .then((j: { salvo: boolean }) => vivo && setSalvo(!!j.salvo))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [logado, aberto, postId]);
  if (!logado || !aberto || salvo === null) return null;
  async function alternar() {
    const antes = salvo;
    setSalvo(!antes);
    setErro(null);
    const f = new FormData();
    f.set("post", postId);
    f.set("ligar", antes ? "0" : "1");
    try {
      const r = await fetch("/api/salvar", { method: "POST", body: f, credentials: "same-origin" });
      const j = (await r.json()) as { ok: boolean; salvo?: boolean; erro?: string };
      if (!j.ok) throw new Error(j.erro);
      setSalvo(!!j.salvo);
    } catch (e) {
      setSalvo(antes);
      setErro((e as Error).message || "Não foi possível agora.");
    }
  }
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" aria-pressed={salvo} onClick={alternar} className={`inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[0.85rem] font-semibold ${salvo ? "border-brand/30 bg-brand-soft text-brand dark:text-glow" : "border-line bg-surface hover:bg-sunken"}`}>
        <Bookmark className={`size-4 ${salvo ? "fill-current" : ""}`} aria-hidden /> {salvo ? "Salvo" : "Salvar"}
      </button>
      {erro && <span role="alert" className="text-[0.8rem] text-brand dark:text-glow">{erro}</span>}
    </span>
  );
}
