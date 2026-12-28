// Como instalar o site como aplicativo: um aparelho por vez (o da pessoa já vem escolhido), com o desenho de onde tocar.
import { useEffect, useState } from "react";
import { Download, Monitor, MoreVertical, Plus, Share, Smartphone, SquarePlus } from "lucide-react";
import { BOTAO_MARCA } from "~/components/base";
import { PageHeader } from "~/components/PageHeader";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import { instalarApp, useOfertaInstalar } from "~/lib/pwa";
import { seo } from "~/lib/seo";

export const meta = () =>
  seo({
    title: "Como instalar o Anime Profile",
    description: "Passo a passo para instalar o Anime Profile como aplicativo no Android, no iPhone e no computador, sem loja de apps.",
    path: "/como-instalar",
  });

type Id = "android" | "iphone" | "computador";
const APARELHOS: { id: Id; nome: string; onde: string; icone: typeof Monitor; passos: string[] }[] = [
  { id: "android", nome: "Android", onde: "Pelo Chrome", icone: Smartphone, passos: ["Abra o site no Chrome.", "Toque no menu de três pontos, no canto superior direito.", "Escolha “Instalar app” ou “Adicionar à tela inicial”."] },
  { id: "iphone", nome: "iPhone e iPad", onde: "Pelo Safari", icone: Smartphone, passos: ["Abra o site no Safari. No iPhone e no iPad, a instalação só funciona por ele.", "Toque no botão de compartilhar, o quadrado com a seta para cima.", "Escolha “Adicionar à Tela de Início”."] },
  { id: "computador", nome: "Computador", onde: "Pelo Chrome ou Edge", icone: Monitor, passos: ["Clique no ícone de instalar, no lado direito da barra de endereço.", "Confirme em “Instalar”.", "O Anime Profile passa a abrir em janela própria, como um programa."] },
];

const ALVO = "grid place-items-center rounded-full bg-gradient-brand shadow-glow";
const Linha = ({ w }: { w: string }) => <span className={`block h-2 rounded-full bg-sunken ${w}`} />;
const Pagina = () => (
  <div className="space-y-2.5 p-3.5">
    <img src="/logo-192.png" alt="" className="size-9" />
    <span className="block aspect-video rounded-xl bg-gradient-brand opacity-80" />
    <Linha w="w-full" />
    <Linha w="w-3/5" />
    <span className="grid grid-cols-2 gap-2.5 pt-1.5">
      <i className="aspect-square rounded-xl bg-sunken" />
      <i className="aspect-square rounded-xl bg-sunken" />
    </span>
  </div>
);

/** Onde tocar, desenhado. Só ilustra os passos escritos ao lado. */
function Desenho({ id }: { id: Id }) {
  if (id === "computador")
    return (
      <div className="w-full max-w-110 overflow-clip rounded-2xl border border-line bg-surface shadow-card">
        <div className="flex items-center gap-2 border-b border-line bg-sunken px-3 py-2.5">
          <span className="flex gap-1.5">{[0, 1, 2].map((i) => <i key={i} className="size-2.5 rounded-full bg-line" />)}</span>
          <span className="ml-1 flex min-w-0 flex-1 items-center justify-between gap-2 rounded-full bg-surface py-1 pr-1 pl-3 text-xs text-ink-soft">
            <span className="truncate">animeprofile.com.br</span>
            <span className={`${ALVO} size-7 shrink-0`}><Download className="size-4" /></span>
          </span>
        </div>
        <div className="relative">
          <div className="grid grid-cols-3 gap-3 p-4 pb-10">
            {[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className={`aspect-video rounded-lg ${i ? "bg-sunken" : "bg-gradient-brand opacity-80"}`} />)}
          </div>
          <div className="absolute top-2 right-3 w-48 rounded-xl border border-line bg-surface p-3 shadow-[0_14px_34px_rgb(0_0_0/.28)]">
            <p className="flex items-center gap-2 text-sm font-semibold"><img src="/logo-192.png" alt="" className="size-6" /> Instalar app?</p>
            <span className="mt-3 block rounded-full bg-gradient-brand py-1.5 text-center text-xs font-semibold">Instalar</span>
          </div>
        </div>
      </div>
    );
  const ios = id === "iphone";
  return (
    <div className="relative h-100 w-54 overflow-clip rounded-[2.4rem] border-[7px] border-[#2a2627] bg-surface shadow-[0_24px_50px_rgb(0_0_0/.3)] dark:border-[#3b3738]">
      <div className={`flex items-center gap-2 px-3 py-2.5 ${ios ? "" : "border-b border-line bg-sunken"}`}>
        {ios ? <span className="mx-auto h-4.5 w-18 rounded-full bg-[#2a2627]" /> : (
          <>
            <span className="flex-1 truncate rounded-full bg-surface px-3 py-1.5 text-[11px] text-ink-soft">animeprofile.com.br</span>
            <span className={`${ALVO} size-7 shrink-0`}><MoreVertical className="size-4" /></span>
          </>
        )}
      </div>
      <Pagina />
      {ios ? (
        <>
          <div className="absolute inset-x-2.5 bottom-16 rounded-2xl border border-line bg-surface p-1.5 shadow-[0_14px_34px_rgb(0_0_0/.3)]">
            <Item texto="Copiar" />
            <Item texto="Tela de Início" forte icone={<SquarePlus className="size-4" />} />
          </div>
          <div className="absolute inset-x-0 bottom-0 flex h-14 items-center justify-around border-t border-line bg-sunken px-4">
            <Linha w="w-5 bg-line!" />
            <span className={`${ALVO} size-9`}><Share className="size-4.5" /></span>
            <Linha w="w-5 bg-line!" />
          </div>
        </>
      ) : (
        <div className="absolute top-12 right-2.5 w-40 rounded-2xl border border-line bg-surface p-1.5 shadow-[0_14px_34px_rgb(0_0_0/.3)]">
          <Item texto="Nova guia" icone={<Plus className="size-4" />} />
          <Item texto="Instalar app" forte icone={<Download className="size-4" />} />
          <Item texto="Compartilhar" />
        </div>
      )}
    </div>
  );
}
const Item = ({ texto, forte = false, icone }: { texto: string; forte?: boolean; icone?: React.ReactNode }) => (
  <span className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold whitespace-nowrap ${forte ? "bg-gradient-brand" : "text-ink-soft"}`}>
    {texto} {icone}
  </span>
);

export default function ComoInstalar() {
  const [id, setId] = useState<Id>("android");
  const oferta = useOfertaInstalar();
  // O aparelho só é conhecido no navegador (o HTML é igual para todos, por causa do cache).
  useEffect(() => {
    const ua = navigator.userAgent;
    setId(/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? "iphone" : /Android/.test(ua) ? "android" : "computador");
  }, []);
  const a = APARELHOS.find((x) => x.id === id)!;
  return (
    <>
      <PageHeader label="Aplicativo" title="O Anime Profile na" destaque="tela inicial" intro="Abre com um toque, em tela própria, e a sua conta continua conectada. É o mesmo site: não passa por loja de apps e quase não ocupa espaço.">
        {oferta === "navegador" && (
          <button type="button" onClick={() => void instalarApp()} className={`${BOTAO_MARCA} mt-6`}>
            <Download className="size-4" aria-hidden /> Instalar agora
          </button>
        )}
      </PageHeader>
      <div className={PAGINA_SEM_TOPO}>
        <div role="group" aria-label="Seu aparelho" className="flex gap-2 max-sm:grid max-sm:grid-cols-3">
          {APARELHOS.map((x) => (
            <button key={x.id} type="button" aria-pressed={x.id === id} onClick={() => setId(x.id)} className={`flex min-h-11 items-center justify-center gap-2 rounded-full px-3 text-sm leading-tight font-semibold sm:px-5 ${x.id === id ? "bg-gradient-brand shadow-glow" : "bg-sunken hover:text-link"}`}>
              <x.icone className="size-4 shrink-0 max-sm:hidden" aria-hidden /> {x.id === "iphone" ? <span>iPhone<span className="max-sm:hidden"> e iPad</span></span> : x.nome}
            </button>
          ))}
        </div>
        <section aria-labelledby="passos" className="mt-4 grid grid-cols-1 items-center gap-8 overflow-clip rounded-3xl bg-surface p-5 shadow-card sm:p-8 lg:grid-cols-2 lg:gap-12 lg:p-12">
          <div aria-live="polite">
            <h2 id="passos" className="font-display text-2xl leading-tight font-bold sm:text-3xl">{a.nome}</h2>
            <p className="mt-1 text-ink-soft">{a.onde}</p>
            <ol className="mt-6 space-y-5">
              {a.passos.map((p, i) => (
                <li key={p} className="flex gap-4 text-[1.05rem] leading-relaxed">
                  <span className="font-display text-3xl leading-none font-bold text-brand tabular-nums dark:text-glow" aria-hidden>{i + 1}</span>
                  <span className="pt-0.5">{p}</span>
                </li>
              ))}
            </ol>
          </div>
          <div aria-hidden className="grid min-h-84 place-items-center rounded-3xl bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--brand)_22%,transparent),transparent)] lg:min-h-105">
            <Desenho id={id} />
          </div>
        </section>
        <p className="mt-5 max-w-2xl text-sm leading-relaxed text-ink-soft">Para tirar, faça como em qualquer aplicativo: segure o ícone e escolha remover. A sua conta e as suas figurinhas continuam guardadas.</p>
      </div>
    </>
  );
}
