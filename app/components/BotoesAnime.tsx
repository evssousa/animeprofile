// "Favoritar", "Seguir" e Compartilhar na ficha do anime (docs/plano-animes-favoritos-seguir.md). A ficha é igual para todos e fica no
// cache da CDN: o HTML traz os botões do visitante (levam ao login) e o navegador de quem está logado troca pelos dele.
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Bell, Heart } from "lucide-react";
import { Compartilhar } from "~/components/news/PartesMateria";
import { absoluteUrl } from "~/lib/site";
import { useMarcador } from "~/lib/use-marcador";
import { useSistemas } from "~/components/layout/UserMenu";

type Acao = "favorito" | "seguir";
type Estado = { favorito: boolean; seguindo: boolean };

export function BotoesAnime({ animeId, titulo, noAr }: { animeId: number; titulo: string; noAr: boolean }) {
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

  const base = "inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-[0.9rem] font-semibold whitespace-nowrap transition sm:flex-none sm:px-5";
  const marca = `${base} bg-gradient-brand hover:opacity-90`;
  const neutro = `${base} bg-sunken hover:text-link`;
  const ligado = `${base} border border-brand/30 bg-brand-soft text-brand dark:text-glow`;
  const compartilhar = <Compartilhar url={absoluteUrl(`/animes/${animeId}`)} title={titulo} />;
  if (!aberto) return <div className="flex">{compartilhar}</div>;
  if (!logado) {
    const login = `/login?redirect=/animes/${animeId}`;
    return (
      <div className="flex gap-2">
        <Link to={login} rel="nofollow" className={marca}>
          <Heart className="size-4" aria-hidden /> Favoritar
        </Link>
        <Link to={login} rel="nofollow" className={neutro}>
          <Bell className="size-4" aria-hidden /> Seguir
        </Link>
        {compartilhar}
      </div>
    );
  }
  return (
    <div>
      <div className="flex gap-2">
        <button
          type="button"
          aria-pressed={!!estado?.favorito}
          disabled={!estado || ocupado === "favorito"}
          onClick={() => alternar("favorito")}
          className={`${estado?.favorito ? ligado : marca}`}
        >
          <Heart className={`size-4 ${estado?.favorito ? "fill-current" : ""}`} aria-hidden />
          {estado?.favorito ? "Favorito" : "Favoritar"}
        </button>
        <button
          type="button"
          aria-pressed={!!estado?.seguindo}
          disabled={!estado || ocupado === "seguir"}
          onClick={() => alternar("seguir")}
          className={`${estado?.seguindo ? ligado : neutro}`}
        >
          <Bell className={`size-4 ${estado?.seguindo ? "fill-current" : ""}`} aria-hidden />
          {estado?.seguindo ? "Seguindo" : "Seguir"}
        </button>
        {compartilhar}
      </div>
      <p aria-live="polite" className={`mt-2 text-[0.85rem] empty:hidden xl:max-w-72 ${msg?.erro ? "text-brand dark:text-glow" : "text-ink-soft"}`}>
        {msg?.texto}
      </p>
    </div>
  );
}
