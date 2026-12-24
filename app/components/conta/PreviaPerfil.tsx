// Prévia ao vivo do cabeçalho do perfil (Editar perfil). Também é onde se troca a foto e a capa. Recebe os valores do formulário por props.
import { Link } from "react-router";
import { Cake, Camera, Eye, Loader2, MapPin, User } from "lucide-react";
import { useEnviarFoto } from "./useEnviarFoto";

export type DadosPrevia = { nome: string; username: string; bio: string; local: string; aniversario: string | null; genero: string | null; nivel: number; avatar: string | null; capa: string | null };

export function PreviaPerfil({ d }: { d: DadosPrevia }) {
  const foto = useEnviarFoto("avatar", d.avatar);
  const capa = useEnviarFoto("capa", d.capa);
  const chip = "inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-xs font-semibold";
  const botao = "grid place-items-center rounded-full text-white";
  return (
    <aside aria-label="Prévia do perfil" className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
      <p className="flex items-center gap-1.5 px-4 pt-3 pb-2 text-[0.7rem] font-bold tracking-[0.12em] text-ink-soft uppercase">
        <Eye className="size-3.5" aria-hidden /> Prévia ao vivo
      </p>
      <div className={`relative aspect-[3/1] overflow-hidden ${capa.url ? "bg-sunken" : "bg-night bg-[radial-gradient(60%_80%_at_50%_0%,color-mix(in_oklab,var(--brand)_35%,transparent),transparent)]"}`}>
        {capa.url && <img src={capa.url} alt="" className="size-full object-cover" />}
        {capa.enviando && <span className="absolute inset-0 grid place-items-center bg-black/40"><Loader2 className="size-6 animate-spin text-white motion-reduce:animate-none" aria-label="Enviando" /></span>}
        <input ref={capa.input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { const er = capa.enviar(e.target.files?.[0] ?? null); if (er) alert(er); e.target.value = ""; }} />
        <button type="button" disabled={capa.enviando} onClick={capa.escolher} className="absolute right-2 bottom-2 inline-flex h-9 items-center gap-1.5 rounded-full bg-black/60 px-3 text-xs font-semibold text-white backdrop-blur hover:bg-black/75 disabled:opacity-60">
          <Camera className="size-4" aria-hidden /> {capa.url ? "Trocar capa" : "Adicionar capa"}
        </button>
      </div>
      <div className="px-4 pb-4">
        <div className="relative -mt-9 inline-block">
          <div className="grid size-[76px] place-items-center overflow-hidden rounded-full bg-brand text-3xl font-extrabold text-brand-ink ring-4 ring-surface">
            {foto.url ? <img src={foto.url} alt="" className="size-full object-cover" /> : (d.nome[0]?.toUpperCase() ?? <User className="size-8" aria-hidden />)}
            {foto.enviando && <span className="absolute inset-0 grid place-items-center rounded-full bg-black/40"><Loader2 className="size-5 animate-spin text-white motion-reduce:animate-none" aria-label="Enviando" /></span>}
          </div>
          <input ref={foto.input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { const er = foto.enviar(e.target.files?.[0] ?? null); if (er) alert(er); e.target.value = ""; }} />
          <button type="button" disabled={foto.enviando} onClick={foto.escolher} aria-label="Trocar foto de perfil" className={`${botao} absolute -right-1 -bottom-1 size-9 bg-gradient-brand ring-4 ring-surface disabled:opacity-60`}>
            <Camera className="size-4" aria-hidden />
          </button>
          <span className="absolute -bottom-1 -left-2 rounded-full bg-brand px-2 py-0.5 text-[0.65rem] font-bold text-brand-ink ring-2 ring-surface">Nv. {d.nivel}</span>
        </div>
        <p className={`mt-2 font-display text-lg font-bold [overflow-wrap:anywhere] ${d.nome.trim() ? "" : "text-ink-soft"}`}>{d.nome.trim() || "Seu nome aparece aqui"}</p>
        <p className="text-sm text-ink-soft">@{d.username || "usuario"}</p>
        {d.bio.trim() && <p className="mt-2 line-clamp-3 text-sm whitespace-pre-line [overflow-wrap:anywhere]">{d.bio.trim()}</p>}
        {(d.aniversario || d.local.trim() || d.genero) && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {d.aniversario && <span className={chip}><Cake className="size-3.5 text-ink-soft" aria-hidden /> {d.aniversario}</span>}
            {d.local.trim() && <span className={chip}><MapPin className="size-3.5 text-ink-soft" aria-hidden /> {d.local.trim()}</span>}
            {d.genero && <span className={chip}>{d.genero}</span>}
          </div>
        )}
        {(foto.erro || capa.erro) && <p role="alert" className="mt-2 text-[0.85rem] font-medium text-brand dark:text-glow">{foto.erro ?? capa.erro}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.85rem] font-semibold">
          {foto.url ? <button type="button" onClick={() => foto.enviar(null, true)} className="py-1.5 text-ink-soft underline">Remover foto</button> : null}
          {capa.url ? <button type="button" onClick={() => capa.enviar(null, true)} className="py-1.5 text-ink-soft underline">Remover capa</button> : null}
          {d.username && <Link to={`/u/${d.username}`} className="py-1.5 text-link hover:underline">Ver perfil completo</Link>}
        </div>
      </div>
    </aside>
  );
}
