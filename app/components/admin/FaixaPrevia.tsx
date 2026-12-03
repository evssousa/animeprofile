// Faixa amarela no topo da prévia "ver como" do mundo otaku (painel): de quem é a conta e os links entre quarto, avatar e
// ficha. docs/plano-quarto-otaku.md, entrega 5, "FaixaPrevia".
import { Link } from "react-router";
import { Eye, UserRound } from "lucide-react";

export function FaixaPrevia({ usuario, atual }: { usuario: { id: string; nome: string; username: string | null; avatarUrl: string | null }; atual: "quarto" | "avatar" | "blog" }) {
  const base = `/admin/users/${usuario.id}`;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-[14px] border border-warn/40 bg-warn/10 px-4 py-3 text-[0.9rem]">
      <Eye className="size-5 shrink-0 text-warn" aria-hidden />
      {usuario.avatarUrl ? (
        <img src={usuario.avatarUrl} alt="" className="size-7 shrink-0 rounded-full object-cover" />
      ) : (
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-sunken"><UserRound className="size-4 text-ink-soft" aria-hidden /></span>
      )}
      <p className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        <b>Prévia:</b> você está vendo como <b>{usuario.nome}</b>
        {usuario.username && <> (@{usuario.username})</>}. O que salvar aqui vale para a conta dele, que ainda não consegue entrar.
      </p>
      <nav aria-label="Prévia" className="flex flex-wrap items-center gap-x-2 font-semibold">
        {atual === "quarto" ? <span className="text-ink-soft">Quarto</span> : <Link to={`${base}/quarto`} className="inline-flex min-h-11 items-center px-1 hover:underline">Quarto</Link>}
        <span aria-hidden>·</span>
        {atual === "avatar" ? <span className="text-ink-soft">Avatar</span> : <Link to={`${base}/avatar`} className="inline-flex min-h-11 items-center px-1 hover:underline">Avatar</Link>}
        <span aria-hidden>·</span>
        {atual === "blog" ? <span className="text-ink-soft">Blog</span> : <Link to={`${base}/blog`} className="inline-flex min-h-11 items-center px-1 hover:underline">Blog</Link>}
        <span aria-hidden>·</span>
        <Link to={base} className="inline-flex min-h-11 items-center px-1 hover:underline">← Voltar à ficha</Link>
      </nav>
    </div>
  );
}
