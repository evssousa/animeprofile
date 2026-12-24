// Conteúdo da página "volta em breve" das contas (PageHeader, o que está guardado e links). Usado pela rota
// contas-em-breve e pelas rotas do mundo otaku enquanto o login está fechado.
import { Link } from "react-router";
import { Coins, Flame, Sparkles } from "lucide-react";
import { useSistemas } from "~/components/layout/UserMenu";
import { BOTAO_MARCA_QUADRADO, BOTAO_SECUNDARIO, CARTAO } from "~/components/base";
import { PageHeader } from "~/components/PageHeader";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import type { SistemaId } from "~/lib/sistemas";

type Atalho = { to: string; label: string; sistema?: SistemaId };

const KEPT = [
  { icon: Coins, title: "AP Coins e Rubis", text: "Seu saldo foi copiado e volta exatamente como estava." },
  { icon: Sparkles, title: "Figurinhas e coleção", text: "Álbuns, figurinhas e fragmentos estão guardados." },
  { icon: Flame, title: "Perfil e sequência", text: "Ninguém perde a sequência de check-in por causa da mudança." },
];
const LINKS: Atalho[] = [
  { to: "/noticias", label: "Notícias" },
  { to: "/animes", label: "Animes" },
  { to: "/quiz", label: "Quiz", sistema: "quiz" },
  { to: "/figurinhas", label: "Figurinhas", sistema: "figurinhas" },
];

const LINKS_RECURSO: Atalho[] = [
  { to: "/figurinhas", label: "Ir para Figurinhas", sistema: "figurinhas" },
  { to: "/quarto", label: "Meu quarto", sistema: "quarto" },
  { to: "/noticias", label: "Notícias" },
];

export function ContasEmBreveConteudo({ label, invite = false, recurso = false }: { label: string | null; invite?: boolean; recurso?: boolean }) {
  const sistema = useSistemas();
  const links = (recurso ? LINKS_RECURSO : LINKS).filter((l) => !l.sistema || sistema(l.sistema).visivel);
  return (
    <>
      <PageHeader
        label={recurso || invite ? "Em breve" : "Contas"}
        title={invite ? "Convites de grupo voltam em breve" : label ? `${label} volta em breve` : recurso ? "Esta parte volta em breve" : "Login e contas voltam em breve"}
        intro={invite ? "Os grupos fazem parte das Mensagens, que ainda estamos refazendo. Eles voltam junto com elas." : recurso ? "Estamos refazendo esta parte. Ela volta em breve." : "O Anime Profile mudou de casa. Notícias, animes, quiz, blog e figurinhas já estão aqui. Entrar, comentar, AP Coins, Rubis e o resto que depende da sua conta voltam em breve: dá uma passada por aqui mais tarde."}
      />
      <div className={`${PAGINA_SEM_TOPO} flex flex-col gap-12`}>
        {recurso && <p className="-mb-6 text-[0.85rem] text-ink-soft">Tinha conta no site antigo? O que você tinha em 15/11 está guardado.</p>}

        <section aria-labelledby="guardado">
          <h2 id="guardado" className="font-display text-2xl font-bold">
            O que é seu está guardado
          </h2>
          <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {KEPT.map(({ icon: Icon, title, text }) => (
              <li key={title} className={`${CARTAO} p-5`}>
                <span className="grid size-10 place-items-center rounded-full bg-brand-soft text-brand dark:text-glow">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-3 font-display font-bold">{title}</h3>
                <p className="mt-1 text-[0.95rem] text-ink-soft">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="enquanto">
          <h2 id="enquanto" className="font-display text-2xl font-bold">
            Enquanto isso
          </h2>
          <div className="mt-4 flex flex-wrap gap-3">
            {links.map((l, i) => (
              <Link
                key={l.to}
                to={l.to}
                className={i === 0 ? BOTAO_MARCA_QUADRADO : BOTAO_SECUNDARIO}
              >
                {l.label}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
