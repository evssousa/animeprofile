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

import type { Route } from "./+types/root";
import "./app.css";
import { Footer } from "./components/layout/Footer";
import { AvisoContas } from "./components/layout/AvisoContas";
import { CookieConsent } from "./components/layout/CookieConsent";
import { BottomNav } from "./components/layout/BottomNav";
import { VoltarTopo } from "./components/layout/VoltarTopo";
import { Header } from "./components/layout/Header";
import { SideNav, sidebarBootstrap } from "./components/layout/SideNav";
import { themeBootstrap } from "./components/layout/ThemeToggle";
import { PageHeader } from "./components/PageHeader";
import { ADS_ENABLED } from "./lib/ads";
import { GA_MEASUREMENT_ID, gaIdValido } from "./analytics/config";
import { consentBootstrap } from "./analytics/consent";
import { GoogleAnalytics } from "./analytics/GoogleAnalytics";
import { sessionHintBootstrap } from "./lib/session-hint";
import { SITE } from "./lib/site";
import { padroesPublicos, sistemaPorId, type SistemaId } from "./lib/sistemas";
import { ContasEmBreveConteudo } from "./components/ContasEmBreveConteudo";
import { FaixaPrevia } from "./components/layout/FaixaPrevia";
import { sistemasPublicos } from "./server/sistemas/sistemas.server";
import { VisitBeacon } from "./visitas/client/VisitBeacon";

const TEM_GA = Boolean(gaIdValido(GA_MEASUREMENT_ID));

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
  // O painel (/admin) e o login (/login) são páginas à parte: sem topo, menu, aviso, rodapé nem barra de baixo do site.
  const inAdmin = /^\/(admin|login)(\/|$)/.test(useLocation().pathname);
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
                <Header />
                <AvisoContas />
                <main id="conteudo" className="flex-1">
                  {children}
                </main>
                <Footer />
              </div>
            </div>
            <BottomNav />
            <VoltarTopo />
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
  // Sistema desligado (portão em app/server/sistemas): 404 + noindex com "<Nome> volta em breve".
  const fechado = isRouteErrorResponse(error) ? (error.data as { sistemaFechado?: SistemaId } | null)?.sistemaFechado : undefined;
  if (fechado) {
    const nome = sistemaPorId(fechado).nome;
    return (
      <>
        <title>{`${nome} volta em breve | ${SITE.name}`}</title>
        <meta name="robots" content="noindex, nofollow" />
        <ContasEmBreveConteudo label={nome} recurso />
      </>
    );
  }
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  let details = notFound
    ? "Este endereço não existe ou foi removido. Confira se digitou certo, ou volte para o início."
    : "O servidor não conseguiu montar esta página. Tente de novo em alguns instantes.";
  let stack: string | undefined;
  if (!notFound && import.meta.env.DEV && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }
  return (
    <>
      <title>{`${notFound ? "Página não encontrada" : "Erro"} | ${SITE.name}`}</title>
      <PageHeader
        label={notFound ? "Erro 404" : "Erro"}
        title={notFound ? "Página não encontrada" : "Algo deu errado"}
        intro={details}
      />
      <div className="mx-auto max-w-[1328px] px-4 py-10 sm:px-8 lg:px-14">
        <Link
          to="/"
          className="inline-block rounded-[9px] bg-brand px-5 py-3 font-bold text-brand-ink hover:brightness-110"
        >
          Voltar para o início
        </Link>
        {stack && (
          <pre className="mt-8 overflow-x-auto rounded-xl bg-sunken p-4 text-xs">
            {stack}
          </pre>
        )}
      </div>
    </>
  );
}
