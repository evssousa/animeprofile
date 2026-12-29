import { Link } from "react-router";

/**
 * Logo + nome (como no antigo). `lateral`: bloco do alto do menu lateral (imagem 40 px, "Anime Profile" com gradiente e a frase
 * abaixo); recolhido (`recolhida`), só a imagem. Sem `lateral`: versão pequena do topo do celular, com o nome sempre em uma linha; para quem entrou
 * (mais botões ao lado) a letra encolhe com a tela, e abaixo de 360 px fica só a imagem
 * (abaixo de 412 px quando há o ícone de Mensagens: com ele o nome não cabe).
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
    <Link to="/" className={`flex shrink-0 items-center gap-2 rounded-lg sm:gap-2.5 ${className}`} aria-label="Anime Profile, página inicial">
      <img src="/logo-192.png" alt="" width={32} height={32} className="size-8 rounded-lg shadow-glow" />
      <span className="font-display text-[0.95rem] leading-none font-bold tracking-tight whitespace-nowrap max-[359px]:logado:hidden! max-[412px]:group-data-[mensagens]/topo:logado:hidden! min-[360px]:text-[1.1rem] max-[429px]:logado:text-[clamp(0.75rem,calc(6.6vw-0.72rem),1rem)]! min-[430px]:text-[1.15rem]">
        Anime <span className="text-gradient-brand">Profile</span>
      </span>
    </Link>
  );
}
