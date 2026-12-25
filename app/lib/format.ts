// Formatos de data e números. Fuso fixo (Brasília) para o servidor e o navegador mostrarem o mesmo texto.
const TZ = "America/Sao_Paulo";

const dateShort = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
const diaMesFmt = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", timeZone: TZ });
const dateLong = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: TZ });
const dateTime = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: TZ });

/** "12 de nov. de 2026" */
export const formatDate = (iso: string | null | undefined) => (iso ? dateShort.format(new Date(iso)) : "");
/** "12 nov." */
export const diaMes = (iso: string | null | undefined) => (iso ? diaMesFmt.format(new Date(iso)).replace(" de ", " ") : "");
/** "12 de novembro de 2026" */
export const formatDateLong = (iso: string | null | undefined) => (iso ? dateLong.format(new Date(iso)) : "");
/** "12 de novembro", com o ano só quando não é o atual. */
export const diaPorExtenso = (iso: string, ano = new Date().getFullYear()) => formatDateLong(iso).replace(` de ${ano}`, "");
/** "12 de novembro de 2026 às 14:30" */
export const formatDateTime = (iso: string | null | undefined) => (iso ? dateTime.format(new Date(iso)).replace(", ", " às ") : "");

export const readingLabel = (minutes: number) => `${minutes} min de leitura`;

/** "agora", "há 5 min", "há 3 h", "há 2 dias" ou a data (mais de 30 dias). Calcular no loader (servidor). */
export function timeAgo(iso: string, now = new Date()): string {
  const s = Math.max(0, (now.getTime() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "agora";
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  const d = Math.floor(s / 86400);
  if (d <= 30) return d === 1 ? "há 1 dia" : `há ${d} dias`;
  return formatDate(iso);
}
