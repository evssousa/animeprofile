// Moldura das páginas de conta (login, criar senha, aceite): fundo, logo, cartão e rodapé. Sem topo, menu lateral nem rodapé do site.
import type { ReactNode } from "react";
import { Link } from "react-router";

export function AuthMoldura({ titulo, children, rodape }: { titulo: string; children: ReactNode; rodape?: ReactNode }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-paper bg-[radial-gradient(60%_45%_at_50%_0%,color-mix(in_oklab,var(--brand)_10%,transparent),transparent)] px-4 py-10 sm:py-16 dark:bg-[radial-gradient(60%_45%_at_50%_0%,color-mix(in_oklab,var(--brand)_16%,transparent),transparent)]">
      <div className="w-full max-w-[440px]">
        <div className="flex flex-col items-center text-center">
          <Link to="/" className="rounded-2xl" aria-label="Anime Profile, página inicial">
            <img
              src="/logo-192.png"
              alt=""
              width={72}
              height={72}
              className="size-16 rounded-2xl shadow-[0_12px_32px_rgba(194,53,43,.25)] ring-2 ring-brand/20 transition-transform hover:-translate-y-0.5 motion-reduce:transition-none sm:size-[72px]"
            />
          </Link>
          <p className="mt-3 text-[1.6rem] leading-tight font-extrabold tracking-[-0.02em]">
            Anime <span className="text-brand dark:text-glow">Profile</span>
          </p>
          <p className="mt-1 text-[0.72rem] font-semibold tracking-[0.2em] text-ink-soft uppercase">Sua comunidade otaku</p>
          <h1 className="sr-only">{titulo}</h1>
        </div>

        <div className="mt-5 rounded-3xl border border-line bg-surface p-6 shadow-[0_20px_50px_-20px_rgba(28,20,20,.18)] sm:p-8 dark:shadow-[0_20px_50px_-20px_rgba(0,0,0,.6)]">{children}</div>
        {rodape}
      </div>
    </div>
  );
}
