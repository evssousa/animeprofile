// Botão Seguir com os estados da relação. Quem não tem conta é levado ao login.
import { Ban, Loader2, UserCheck, UserPlus, Users, type LucideIcon } from "lucide-react";
import { Link } from "react-router";
import type { VinculoVisto } from "./use-relacao";

type Visual = { texto: string; aoPassar?: string; icone: LucideIcon | null; classe: string };

export function BotaoSeguir({ v, username, nome, compacto = false, noite = false, largo = false, linha = false }: { v: VinculoVisto; username: string; nome: string; compacto?: boolean; noite?: boolean; /** No topo do perfil: maior, sem contorno e na largura toda do celular. */ largo?: boolean; /** Dentro de um aviso: só "Seguir", sem ícone nem contorno. */ linha?: boolean }) {
  if (!v.carregado || v.relacao === "eu") return null;
  const base = `group inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-bold transition disabled:cursor-not-allowed ${largo ? "h-[46px] px-5 !font-semibold max-lg:w-full" : linha ? "h-10 px-4 text-sm !font-semibold" : compacto ? "h-8 px-3 text-[0.78rem]" : "h-11 px-5 text-[0.9rem]"}`;
  const borda = largo || linha ? "bg-sunken hover:text-link" : noite ? "border border-white/25 text-white hover:bg-white/10" : "border border-line bg-surface hover:bg-sunken";
  const VISUAIS: Record<string, Visual> = {
    nenhuma: { texto: "Seguir", icone: UserPlus, classe: "bg-gradient-brand text-white shadow-glow hover:opacity-90" },
    te_segue: { texto: linha ? "Seguir" : "Seguir de volta", icone: linha ? null : UserPlus, classe: "bg-gradient-brand text-white shadow-glow hover:opacity-90" },
    seguindo: { texto: "Seguindo", aoPassar: "Deixar de seguir", icone: UserCheck, classe: borda },
    amigos: { texto: "Amigos", aoPassar: "Deixar de seguir", icone: Users, classe: `${largo || linha ? "" : "border border-ok/30"} bg-ok-soft text-ok` },
    bloqueado: v.bloqueio === "eu" ? { texto: "Desbloquear", icone: Ban, classe: `${borda} text-ink-soft` } : { texto: "Indisponível", icone: null, classe: `${borda} opacity-50` },
  };
  const s = VISUAIS[v.relacao];
  const Icone = s.icone;
  const tam = compacto ? "size-3.5" : "size-4";
  if (!v.logado) {
    return (
      <Link to={`/login?redirect=${encodeURIComponent(`/u/${username}`)}`} className={`${base} ${s.classe} ${largo ? "max-lg:flex-1" : ""}`}>
        <UserPlus className={tam} aria-hidden /> Seguir
      </Link>
    );
  }
  const icone = v.ocupado ? <Loader2 className={`${tam} animate-spin motion-reduce:animate-none`} aria-hidden /> : Icone && <Icone className={tam} aria-hidden />;
  // No topo do perfil, os dois textos ocupam o mesmo lugar: o botão não muda de largura com o cursor em cima.
  const fixo = largo && Boolean(s.aoPassar);
  const clicar = () => {
    if (v.relacao === "bloqueado") return void v.agir("desbloquear");
    if (v.relacao === "amigos" && !window.confirm(`Deixar de seguir ${nome}? Vocês deixam de ser amigos.`)) return;
    void v.agir(v.relacao === "seguindo" || v.relacao === "amigos" ? "deixar" : "seguir");
  };
  return (
    <span className={`relative inline-flex ${largo ? "max-lg:flex-1" : ""}`}>
      <button
        type="button"
        onClick={clicar}
        disabled={v.ocupado || (v.relacao === "bloqueado" && v.bloqueio !== "eu")}
        aria-label={s.aoPassar ? `${s.texto}. Deixar de seguir ${nome}` : `${s.texto} ${nome}`}
        className={`${base} ${s.classe} ${v.ocupado ? "opacity-70" : ""} ${v.aviso?.tom === "ok" ? "motion-safe:animate-[ap-balao_420ms_cubic-bezier(.2,1.6,.4,1)_both]" : ""}`}
      >
        {!fixo && icone}
        {fixo ? (
          <span className="grid place-items-center">
            <span className="inline-flex items-center gap-2 [grid-area:1/1] lg:group-hover:invisible lg:group-focus-visible:invisible">{icone} {s.texto}</span>
            <span className="invisible text-brand [grid-area:1/1] group-hover:visible group-focus-visible:visible max-lg:hidden dark:text-glow">{s.aoPassar}</span>
          </span>
        ) : s.aoPassar ? (
          <>
            <span className="group-hover:hidden group-focus-visible:hidden">{s.texto}</span>
            <span className="hidden text-brand group-hover:inline group-focus-visible:inline dark:text-glow">{s.aoPassar}</span>
          </>
        ) : (
          s.texto
        )}
      </button>
      {v.aviso && (
        <span role="status" className={`absolute top-full right-0 z-30 mt-1.5 w-max max-w-[16rem] rounded-xl border border-line bg-surface px-3 py-1.5 text-left text-[0.78rem] font-semibold shadow-card ${v.aviso.tom === "erro" ? "text-brand dark:text-glow" : "text-ok"}`}>
          {v.aviso.texto}
        </span>
      )}
    </span>
  );
}
