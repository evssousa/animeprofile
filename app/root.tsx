import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLocation,
} from "react-router";

import { Ghost } from "lucide-react";
import type { Route } from "./+types/root";
import folha from "./app.css?url";
import { Footer } from "./components/layout/Footer";
import { CookieConsent } from "./components/layout/CookieConsent";
import { BottomNav } from "./components/layout/BottomNav";
import { AvisoMissao } from "./components/missoes/AvisoMissao";
import { VoltarTopo } from "./components/layout/VoltarTopo";
import { Header } from "./components/layout/Header";
import { SideNav, sidebarBootstrap } from "./components/layout/SideNav";
import { themeBootstrap } from "./components/layout/ThemeToggle";
import { BOTAO_MARCA_QUADRADO, BOTAO_SECUNDARIO } from "./components/base";
import { ADS_ENABLED } from "./lib/ads";
import { GA_MEASUREMENT_ID, gaIdValido } from "./analytics/config";
import { consentBootstrap } from "./analytics/consent";
import { GoogleAnalytics } from "./analytics/GoogleAnalytics";
import { sessionHintBootstrap } from "./lib/session-hint";
import { SITE } from "./lib/site";
import { padroesPublicos } from "./lib/sistemas";
import { FaixaPrevia } from "./components/layout/FaixaPrevia";
import { sistemasPublicos } from "./server/sistemas/sistemas.server";
import { VisitBeacon } from "./visitas/client/VisitBeacon";
import { PAGINA } from "~/lib/layout";
import { guardarCampanha } from "~/lib/campanha";

const TEM_GA = Boolean(gaIdValido(GA_MEASUREMENT_ID));
// Antes de a pessoa navegar: guarda de qual anúncio ela veio (só na memória).
guardarCampanha();

export const links: Route.LinksFunction = () => [
  { rel: "icon", href: "/favicon.png", type: "image/png" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
  { rel: "manifest", href: "/manifest.webmanifest" },
  {
    rel: "alternate",
    type: "application/rss+xml",
    title: "Anime Profile: notícias e artigos",
    href: "/rss.xml",
  },
  // a folha de estilo antes dos scripts: no 4G ela esperava dezenas de arquivos para a tela aparecer
  { rel: "stylesheet", href: folha },
  { rel: "preload", href: "/fonts/inter-latin-var.woff2", as: "font", type: "font/woff2", crossOrigin: "anonymous" },
  { rel: "preload", href: "/fonts/outfit-latin-var.woff2", as: "font", type: "font/woff2", crossOrigin: "anonymous" },
];

// Sistemas abertos a todos (docs/plano-sistemas-interruptores.md): igual para todos, sem ler o pedido, então o HTML segue em cache.
// Nunca lança (o site não pode cair junto com o banco). Só recarrega depois de um envio (ex.: o painel mudando um interruptor).
export async function loader() {
  return { sistemas: await sistemasPublicos().catch(() => padroesPublicos()) };
}

export function shouldRevalidate({ formMethod, defaultShouldRevalidate }: { formMethod?: string; defaultShouldRevalidate: boolean }) {
  return formMethod ? defaultShouldRevalidate : false;
}

export function Layout({ children }: { children: React.ReactNode }) {
  // O painel (/admin), o login (/login) e a criação/recuperação de senha são páginas à parte: sem topo, menu, aviso, rodapé nem barra de baixo do site.
  const inAdmin = /^\/(admin|login|esqueci-senha|redefinir-senha|cadastro|confirmar-conta|boas-vindas|aceite)(\/|$)/.test(useLocation().pathname);
  // Mensagens: sem rodapé; com uma conversa aberta no celular, também sem topo, barra de baixo e avisos (a conversa ocupa a tela).
  const caminho = useLocation().pathname;
  const emMensagens = /^\/mensagens(\/|$)/.test(caminho);
  const soNoComputador = /^\/mensagens\/./.test(caminho) ? "max-lg:hidden" : "contents";
  return (
    <html lang="pt-BR" data-theme="dark" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover"
        />
        <meta name="theme-color" content="#0d0d0d" />
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
        <script dangerouslySetInnerHTML={{ __html: sidebarBootstrap }} />
        <script dangerouslySetInnerHTML={{ __html: sessionHintBootstrap }} />
        {(ADS_ENABLED || TEM_GA) && !inAdmin && <script dangerouslySetInnerHTML={{ __html: consentBootstrap() }} />}
        <Meta />
        <Links />
      </head>
      <body className="flex min-h-dvh flex-col antialiased">
        {inAdmin ? (
          children
        ) : (
          <>
            <a
              href="#conteudo"
              className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-brand focus:px-4 focus:py-2 focus:text-brand-ink"
            >
              Pular para o conteúdo
            </a>
            <div className="flex flex-1">
              <SideNav />
              <div className="flex min-w-0 flex-1 flex-col overflow-x-clip pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
                <div className={soNoComputador}>
                  <Header />
                </div>
                <main id="conteudo" className="flex-1">
                  {children}
                </main>
                {!emMensagens && <Footer />}
              </div>
            </div>
            <div className={soNoComputador}>
              <BottomNav />
              <AvisoMissao />
            </div>
            {!emMensagens && <VoltarTopo />}
          </>
        )}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return (
    <>
      <FaixaPrevia />
      <Outlet />
      <CookieConsent />
      <VisitBeacon />
      {TEM_GA && <GoogleAnalytics id={GA_MEASUREMENT_ID} />}
    </>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  let details = notFound
    ? "Este endereço não existe ou foi removido. Confira se digitou certo ou volte para o início."
    : "O servidor não conseguiu montar esta página. Tente de novo em alguns instantes.";
  let stack: string | undefined;
  if (!notFound && import.meta.env.DEV && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }
  return (
    <>
      <title>{`${notFound ? "Página não encontrada" : "Erro"} | ${SITE.name}`}</title>
      <div className={`${PAGINA} flex min-h-[65dvh] flex-col items-center justify-center text-center`}>
        <div className="relative grid size-28 place-items-center rounded-full bg-sunken" aria-hidden>
          <Ghost className="size-14 text-brand dark:text-glow" />
          <span className="absolute -top-2 -right-2 grid h-10 min-w-10 place-items-center rounded-full border border-line bg-surface px-2 font-display text-sm font-bold text-brand dark:text-glow">
            {notFound ? "404" : "Erro"}
          </span>
        </div>
        <h1 className="mt-6 font-display text-3xl font-bold tracking-tight text-balance sm:text-4xl">
          {notFound ? "Página perdida no multiverso" : "Algo deu errado"}
        </h1>
        <p className="mt-3 max-w-sm text-ink-soft text-pretty">{details}</p>
        <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
          <Link to="/" className={BOTAO_MARCA_QUADRADO}>
            Voltar para o início
          </Link>
          <button type="button" onClick={() => (notFound ? window.history.back() : window.location.reload())} className={BOTAO_SECUNDARIO}>
            {notFound ? "Voltar atrás" : "Tentar de novo"}
          </button>
        </div>
        {stack && (
          <pre className="mt-8 max-w-full overflow-x-auto text-left rounded-xl bg-sunken p-4 text-xs">
            {stack}
          </pre>
        )}
      </div>
    </>
  );
}
