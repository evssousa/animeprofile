// /animes/calendario: episódios dos próximos 7 dias, por dia, no horário de Brasília.
import { useEffect, useState } from "react";
import { AdSlot } from "~/components/ads/AdSlot";
import type { Route } from "./+types/animes-calendario";
import { AiringRow } from "~/components/anime";
import { AnimeTabs } from "~/components/AnimeTabs";
import { PageHeader } from "~/components/PageHeader";
import { brDay, brDayLabel, juntarEpisodios } from "~/lib/anime";
import { seo } from "~/lib/seo";
import { airingBetween, type AiringItem } from "~/server/anime/anime.server";
import { PAGINA_SEM_TOPO } from "~/lib/layout";

export async function loader() {
  const start = new Date(`${brDay(new Date())}T00:00:00-03:00`);
  const items = await airingBetween(start, new Date(start.getTime() + 7 * 86400_000));
  const days: { key: string; label: string; total: number; items: AiringItem[] }[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start.getTime() + i * 86400_000 + 12 * 3600_000);
    days.push({ key: brDay(d), label: i === 0 ? "Hoje" : i === 1 ? "Amanhã" : brDayLabel(d), total: 0, items: [] });
  }
  for (const it of items) days.find((d) => d.key === brDay(it.airingAt))?.items.push(it);
  for (const d of days) {
    d.total = d.items.length;
    d.items = juntarEpisodios(d.items);
  }
  return { days };
}

export function meta() {
  return seo({
    title: "Calendário de animes da semana",
    description: "Que horas sai o próximo episódio: os animes da semana, dia a dia, no horário de Brasília.",
    path: "/animes/calendario",
  });
}

export default function Calendario({ loaderData }: Route.ComponentProps) {
  // Celular: um dia por vez (chips no alto). O HTML do servidor traz os 7 dias; só depois de montar os outros dias saem da tela abaixo de lg.
  const [dia, setDia] = useState<string | null>(null);
  useEffect(() => setDia(loaderData.days[0]?.key ?? null), [loaderData.days]);
  return (
    <>
      <PageHeader label="Animes" title="Calendário da semana" intro="Os episódios dos próximos 7 dias, no horário de Brasília. O horário é o da exibição no Japão; no streaming pode chegar algumas horas depois." />
      <AnimeTabs />
      <nav aria-label="Dia da semana" className="sticky top-[60px] deitado:top-0 z-20 border-b border-line bg-paper/95 backdrop-blur topo-oculto:top-0 lg:hidden motion-safe:transition-[top]">
        <ul className="flex gap-2 overflow-x-auto px-4 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {loaderData.days.map((d) => (
            <li key={d.key} className="shrink-0">
              <button
                type="button"
                aria-pressed={dia === d.key}
                onClick={() => {
                  setDia(d.key);
                  window.scrollTo({ top: 0 });
                }}
                className={`inline-flex h-12 flex-col items-center justify-center rounded-xl px-3.5 leading-tight ${dia === d.key ? "bg-ink text-paper" : "border border-line bg-surface"}`}
              >
                <span className="text-[0.85rem] font-bold first-letter:uppercase">{d.label.split(",")[0]}</span>
                <span className={`text-[0.7rem] ${dia === d.key ? "text-paper/70" : "text-ink-soft"}`}>{d.total} ep.</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <div className={`${PAGINA_SEM_TOPO} flex pt-6 sm:pt-8 flex-col gap-12`}>
        {loaderData.days.map((day) => (
          <section key={day.key} aria-labelledby={`dia-${day.key}`} className={`flex flex-col gap-5 ${dia !== null && dia !== day.key ? "max-lg:hidden" : ""}`}>
            <h2 id={`dia-${day.key}`} className="font-display text-2xl font-bold first-letter:uppercase">
              {day.label}
              <span className="ml-2 text-[0.95rem] font-semibold text-ink-soft normal-case">
                {day.total === 1 ? "1 episódio" : `${day.total} episódios`}
              </span>
            </h2>
            {day.items.length ? (
              <div className="flex flex-col max-lg:-mt-3 lg:grid lg:grid-cols-6 lg:gap-x-4 lg:gap-y-6 xl:grid-cols-8">
                {day.items.map((it) => (
                  // "já passou" só depois de montar (dia !== null), para o HTML do servidor bater com o do navegador.
                  <AiringRow key={`${it.anime.id}-${it.episode}`} item={it} passou={dia !== null && new Date(it.airingAt).getTime() < Date.now()} />
                ))}
              </div>
            ) : (
              <p className="text-ink-soft">Nenhum episódio neste dia.</p>
            )}
          </section>
        ))}
        <AdSlot slot="list" />
      </div>
    </>
  );
}
