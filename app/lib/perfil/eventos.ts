// Datas dos emblemas de evento (Réveillon, Halloween...), sem banco. docs/plano-conquistas.md.
export type EventoCalendario = { slug: string; start_month: number; start_day: number; end_month: number; end_day: number; activity: string; threshold: number };
export type Janela = { inicio: string; fim: string };

const iso = (ano: number, mes: number, dia: number) => new Date(Date.UTC(ano, mes - 1, dia)).toISOString().slice(0, 10);
export const somaDias = (dia: string, n: number) => new Date(Date.parse(`${dia}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
/** O n-ésimo dia da semana do mês (0 = domingo). */
const enesimo = (ano: number, mes: number, semana: number, n: number) => 1 + ((semana - new Date(Date.UTC(ano, mes - 1, 1)).getUTCDay() + 7) % 7) + (n - 1) * 7;

/** Estes mudam de dia a cada ano: 2º domingo de maio e o dia seguinte à 4ª quinta de novembro. */
const MOVEIS: Record<string, (ano: number) => string> = {
  dia_maes_otaku: (ano) => iso(ano, 5, enesimo(ano, 5, 0, 2)),
  black_friday_otaku: (ano) => iso(ano, 11, enesimo(ano, 11, 4, 4) + 1),
};

/** Depois do fim, ainda confere por estes dias (a rotina pode atrasar; o check-in da manhã seguinte ainda vale para a véspera). */
const FOLGA = 2;

/** A janela que está valendo ou a próxima (deste ano ou do que vem). */
export function proximaJanela(e: EventoCalendario, hoje: string): Janela {
  const ano = Number(hoje.slice(0, 4));
  const de = (a: number): Janela => {
    const movel = MOVEIS[e.slug]?.(a);
    return { inicio: movel ?? iso(a, e.start_month, e.start_day), fim: movel ?? iso(a, e.end_month, e.end_day) };
  };
  const esta = de(ano);
  return esta.fim >= hoje ? esta : de(ano + 1);
}

/** A janela do evento que está valendo (ou acabou de acabar) no dia `hoje` (AAAA-MM-DD, Brasília). */
export function janelaDoEvento(e: EventoCalendario, hoje: string): Janela | null {
  const ano = Number(hoje.slice(0, 4));
  for (const a of [ano, ano - 1]) {
    const movel = MOVEIS[e.slug]?.(a);
    const inicio = movel ?? iso(a, e.start_month, e.start_day);
    const fim = movel ?? iso(a, e.end_month, e.end_day);
    if (inicio <= hoje && hoje <= somaDias(fim, FOLGA)) return { inicio, fim };
  }
  return null;
}
