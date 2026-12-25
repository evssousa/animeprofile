import { Link } from "react-router";

/**
 * Logo + nome (como no antigo). `lateral`: bloco do alto do menu lateral (imagem 40 px, "Anime Profile" com gradiente e a frase
 * abaixo); recolhido (`recolhida`), só a imagem. Sem `lateral`: versão pequena do topo do celular, com o nome em duas linhas até 430 px (ao lado
 * dos botões de quem entrou não cabe em uma) e só a imagem para quem entrou num celular de menos de 360 px.
 */
export function Logo({ lateral = false, recolhivel = true, semFrase = false, className = "" }: { lateral?: boolean; recolhivel?: boolean; semFrase?: boolean; className?: string }) {
  if (lateral)
    return (
      <Link to="/" className={`flex shrink-0 items-center gap-3 rounded-xl ${recolhivel ? "lg:justify-center xl:justify-start xl:mini:justify-center" : ""} ${className}`} aria-label="Anime Profile, página inicial">
        <img src="/logo-192.png" alt="" width={40} height={40} className="size-10 shrink-0 rounded-xl shadow-glow" />
        <span className={`min-w-0 leading-none ${recolhivel ? "lg:sr-only xl:not-sr-only xl:mini:sr-only" : ""}`}>
          <span className="block font-display text-lg font-bold tracking-tight">
            Anime <span className="text-gradient-brand">Profile</span>
          </span>
          {!semFrase && <span className="mt-1 block text-[11px] font-medium tracking-[0.12em] whitespace-nowrap text-ink-soft uppercase">Sua comunidade otaku!</span>}
        </span>
      </Link>
    );
  return (
    <Link to="/" className={`flex shrink-0 items-center gap-2.5 rounded-lg ${className}`} aria-label="Anime Profile, página inicial">
      <img src="/logo-192.png" alt="" width={32} height={32} className="size-8 rounded-lg shadow-glow" />
      <span className="font-display text-base leading-none font-bold tracking-tight whitespace-nowrap max-[359px]:logado:hidden! min-[430px]:text-[1.15rem]">
        Anime <br className="min-[430px]:hidden" />
        <span className="text-gradient-brand">Profile</span>
      </span>
    </Link>
  );
}
