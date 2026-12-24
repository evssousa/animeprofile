// "Favoritar" e "Seguir lançamentos" na ficha do anime (docs/plano-animes-favoritos-seguir.md). Só aparecem no navegador de quem
// está logado e com o sistema aberto: a ficha é igual para todos e fica no cache da CDN.
import { useEffect, useState } from "react";
import { Bell, Heart } from "lucide-react";
import { useMarcador } from "~/lib/use-marcador";
import { useSistemas } from "~/components/layout/UserMenu";

type Acao = "favorito" | "seguir";
type Estado = { favorito: boolean; seguindo: boolean };

export function BotoesAnime({ animeId, noAr }: { animeId: number; noAr: boolean }) {
  const { logado } = useMarcador();
  const aberto = useSistemas()("animes-listas").visivel;
  const [estado, setEstado] = useState<Estado | null>(null);
  const [ocupado, setOcupado] = useState<Acao | null>(null);
  const [msg, setMsg] = useState<{ texto: string; erro: boolean } | null>(null);

  useEffect(() => {
    if (!logado || !aberto) return;
    let vivo = true;
    fetch(`/api/eu/anime?anime=${animeId}`, { credentials: "same-origin" })
      .then((r) => r.json())
      .then((j: Estado) => vivo && setEstado({ favorito: !!j.favorito, seguindo: !!j.seguindo }))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [logado, aberto, animeId]);

  if (!logado || !aberto || !estado) return null;

  async function alternar(acao: Acao) {
    if (!estado || ocupado) return;
    const campo = acao === "favorito" ? "favorito" : "seguindo";
    const ligar = !estado[campo];
    setOcupado(acao);
    setMsg(null);
    setEstado({ ...estado, [campo]: ligar });
    const f = new FormData();
    f.set("anime", String(animeId));
    f.set("acao", acao);
    f.set("ligar", ligar ? "1" : "0");
    try {
      const r = await fetch("/api/eu/anime", { method: "POST", body: f, credentials: "same-origin" });
      const j = (await r.json()) as { ok: boolean; ligado?: boolean; erro?: string };
      if (!j.ok) throw new Error(j.erro);
      setEstado((e) => (e ? { ...e, [campo]: !!j.ligado } : e));
      setMsg({ erro: false, texto: acao === "favorito" ? (ligar ? "Adicionado aos favoritos do seu perfil." : "Tirado dos favoritos.") : ligar ? (noAr ? "Pronto: avisamos no sino quando sair episódio novo." : "Pronto: avisamos no sino quando voltar a sair episódio.") : "Você não vai mais receber avisos deste anime." });
    } catch (e) {
      setEstado((s) => (s ? { ...s, [campo]: !ligar } : s));
      setMsg({ erro: true, texto: (e as Error).message || "Não foi possível agora. Tente de novo." });
    } finally {
      setOcupado(null);
    }
  }

  const base = "inline-flex h-11 items-center gap-2 rounded-full px-5 text-[0.9rem] font-semibold transition disabled:opacity-60";
  return (
    <div className="mt-5">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={estado.favorito}
          disabled={ocupado === "favorito"}
          onClick={() => alternar("favorito")}
          className={`${base} ${estado.favorito ? "border border-brand/30 bg-brand-soft text-brand dark:text-glow" : "bg-gradient-brand shadow-glow hover:opacity-90"}`}
        >
          <Heart className={`size-4 ${estado.favorito ? "fill-current" : ""}`} aria-hidden />
          {estado.favorito ? "Favoritado" : "Favoritar"}
        </button>
        <button
          type="button"
          aria-pressed={estado.seguindo}
          disabled={ocupado === "seguir"}
          onClick={() => alternar("seguir")}
          className={`${base} ${estado.seguindo ? "border border-brand/30 bg-brand-soft text-brand dark:text-glow" : "border border-line bg-surface/90 hover:bg-sunken"}`}
        >
          <Bell className={`size-4 ${estado.seguindo ? "fill-current" : ""}`} aria-hidden />
          {estado.seguindo ? "Seguindo lançamentos" : "Seguir lançamentos"}
        </button>
      </div>
      <p aria-live="polite" className={`mt-2 min-h-5 text-[0.85rem] ${msg?.erro ? "text-brand dark:text-glow" : "text-ink-soft"}`}>
        {msg?.texto}
      </p>
    </div>
  );
}
