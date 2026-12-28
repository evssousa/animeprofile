// Faixa vermelha do fim das páginas da News: o convite para quem não tem sessão e as missões de hoje (ou o próximo pacote) para quem tem.
// Os dados de quem está logado só são buscados quando a faixa chega perto da tela: aí a leitura desta matéria já contou.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { nf } from "~/components/economia/checkin/util";
import { BOTAO_BRANCO, Convite, PacoteDaFaixa, useSeuDia } from "~/components/home/SeuDia";
import { useSistemas } from "~/components/layout/UserMenu";
import { Cena } from "~/components/recompensas/Bau";
import { PACOTES, proximoTipo } from "~/lib/economia/pacotes";
import type { SeuDiaDados } from "~/routes/api.eu-dia";

export function FaixaFim({ titulo, texto, pacote = true }: { titulo?: string; texto?: string; /** O pacotinho ao lado do convite. */ pacote?: boolean }) {
  const sistema = useSistemas();
  return (
    <>
      <Convite cadastro={sistema("cadastro").visivel} figurinhas={pacote && sistema("figurinhas").visivel} titulo={titulo} texto={texto} />
      <FaixaLogado />
    </>
  );
}

function FaixaLogado() {
  const ref = useRef<HTMLDivElement>(null);
  const [perto, setPerto] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setPerto(true), { rootMargin: "500px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const dia = useSeuDia(perto);
  if (dia === "nada") return null;
  return (
    <div ref={ref} className="hidden logado:block">
      {dia ? <FaixaDoDia dia={dia} /> : <div className="min-h-44" aria-hidden />}
    </div>
  );
}

/** O que dizer hoje: prêmio pronto, AP que falta ganhar ou, com as missões feitas, o caminho até o próximo pacote. */
export function textoDaFaixa({ missoes: m, pacote: p }: SeuDiaDados): { titulo: string; texto: string; to: string; botao: string } | null {
  const pronto = p && (p.gratis || p.diario || p.ap >= p.alvo);
  const pacote = !p ? "" : p.diario ? "O pacote de figurinhas de hoje é grátis." : pronto ? "Você já pode abrir um pacote de figurinhas." : `Faltam ${nf.format(p.alvo - p.ap)} AP para o seu próximo pacote.`;
  if (m && m.prontas > 0) return { titulo: m.prontas === 1 ? "1 prêmio pronto para pegar" : `${m.prontas} prêmios prontos para pegar`, texto: `Você completou missões hoje. ${pacote}`.trim(), to: "/missoes", botao: "Pegar" };
  if (m && m.apRestante > 0) return { titulo: "Missões de hoje", texto: `Ainda dá para ganhar ${nf.format(m.apRestante)} AP. ${pacote}`.trim(), to: "/missoes", botao: "Ver missões" };
  if (p) return { titulo: pronto ? "Tem pacote esperando por você" : "Seu próximo pacote", texto: pacote, to: "/figurinhas", botao: "Ver figurinhas" };
  return null;
}

export function FaixaDoDia({ dia }: { dia: SeuDiaDados }) {
  const t = textoDaFaixa(dia);
  if (!t) return null;
  const tipo = proximoTipo(dia.pacote ?? { gratis: false });
  return (
    <Cena aria-label={t.titulo} className="cena--lado cena--convite flex items-center gap-4.5 px-5 py-6 sm:gap-10 sm:px-10 lg:px-14">
      {dia.pacote && PACOTES[tipo] && <PacoteDaFaixa tipo={tipo} />}
      <div className="flex min-w-0 flex-1 flex-col items-start gap-x-10 gap-y-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-display text-[1.45rem] leading-tight font-bold text-balance sm:text-3xl lg:text-4xl">{t.titulo}</h2>
          <p className="mt-1.5 max-w-xl text-sm text-[#ffdcd2] sm:text-base">{t.texto}</p>
        </div>
        <Link to={t.to} className={BOTAO_BRANCO}>
          {t.botao}
        </Link>
      </div>
    </Cena>
  );
}
