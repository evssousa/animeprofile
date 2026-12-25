// Primeira tela de quem acabou de confirmar a conta (/boas-vindas). Só com sessão.
import { Link, redirect, useSearchParams } from "react-router";
import { CalendarCheck, ChevronRight, Sofa, Sparkles } from "lucide-react";
import type { Route } from "./+types/boas-vindas";
import { PACOTES } from "~/lib/economia/pacotes";
import { AuthMoldura } from "~/components/AuthMoldura";
import { BOTAO_SECUNDARIO } from "~/components/base";
import { Notice } from "~/components/form";
import { useSistemas } from "~/components/layout/UserMenu";
import { safeRedirect } from "~/lib/safe-redirect";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";

export const meta = () => [{ title: "Boas-vindas | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }];

export async function loader({ request }: Route.LoaderArgs) {
  const u = await obterUsuarioLogado(request);
  if (!u) throw redirect("/login");
  return { username: u.username ?? u.nome };
}

const ATALHOS = [
  { sid: "figurinhas", para: "/figurinhas#sortear", icone: Sparkles, titulo: "Abra seu pacote grátis", texto: `${PACOTES.gratis.quantas} figurinhas por nossa conta.` },
  { sid: "checkin", para: "/check-in", icone: CalendarCheck, titulo: "Faça seu primeiro check-in", texto: "AP Coins todo dia, com prêmio que cresce." },
  { sid: "quarto", para: "/quarto/avatar", icone: Sofa, titulo: "Monte seu boneco e seu quarto", texto: "Decore seu canto e visite os quartos da galera." },
] as const;

export default function BoasVindas({ loaderData }: Route.ComponentProps) {
  const sistema = useSistemas();
  const [sp] = useSearchParams();
  const voltar = sp.get("redirect");
  return (
    <AuthMoldura titulo="Boas-vindas">
      <div className="flex flex-col items-center text-center">
        <span className="grid size-16 place-items-center rounded-full bg-brand-soft font-display text-2xl font-bold text-brand dark:text-glow dark:text-link" aria-hidden>
          {loaderData.username.slice(0, 1).toUpperCase()}
        </span>
        <h2 className="mt-3 font-display text-[1.4rem] font-bold break-words">Boas-vindas, @{loaderData.username}!</h2>
        <p className="mt-1 text-ink-soft">Sua conta está pronta. Por onde começar:</p>
      </div>
      {sp.get("u") === "1" && (
        <div className="mt-4">
          <Notice tone="ok">
            O @ que você escolheu foi pego antes. Sua conta ficou <strong>@{loaderData.username}</strong>; dá para trocar em Editar perfil.
          </Notice>
        </div>
      )}
      <ul className="mt-5 flex flex-col gap-2">
        {ATALHOS.filter((a) => sistema(a.sid).visivel).map(({ sid, para, icone: Icone, titulo, texto }, i) => (
          <li key={sid}>
            <Link to={para} className={`flex items-center gap-3 rounded-2xl border bg-surface p-3 hover:bg-sunken focus-visible:outline-2 focus-visible:outline-link ${i === 0 ? "border-brand/40" : "border-line"}`}>
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand dark:text-glow dark:text-link">
                <Icone className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{titulo}</span>
                <span className="block text-[0.85rem] text-ink-soft">{texto}</span>
              </span>
              <ChevronRight className="size-[18px] shrink-0 text-ink-soft" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-center">
        <Link to="/configuracoes" className="text-[0.9rem] font-semibold text-link underline">
          Completar meu perfil
        </Link>
      </p>
      <Link to={safeRedirect(voltar, "/")} className={`${BOTAO_SECUNDARIO} mt-3 w-full`}>
        {voltar ? "Continuar de onde parei" : "Ir para a página inicial"}
      </Link>
    </AuthMoldura>
  );
}
