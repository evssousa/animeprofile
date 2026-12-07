// Regras dos campos de Editar perfil (puro: servidor e navegador usam as mesmas). docs/plano-editar-perfil.md.
export const LIMITES = { nome: 40, bio: 300, sobre: 3000, local: 60 } as const;
/** Idade mínima dos Termos de Uso (seção 1: 16 anos). */
export const IDADE_MINIMA = 16;

export const GENEROS = [
  { value: "", label: "Não informar" },
  { value: "female", label: "Feminino" },
  { value: "male", label: "Masculino" },
  { value: "non_binary", label: "Não-binário" },
  { value: "other", label: "Outro" },
  { value: "prefer_not_say", label: "Prefiro não dizer" },
] as const;
/** Gêneros que aparecem no perfil público. */
export const GENEROS_PUBLICOS = ["female", "male", "non_binary", "other"];
export const rotuloGenero = (v: string | null | undefined) => GENEROS.find((g) => g.value === v && GENEROS_PUBLICOS.includes(v ?? ""))?.label ?? null;

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
/** "2001-03-12" → "12 de março". Nunca devolve o ano. */
export function diaEMes(data: string | null | undefined): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(data ?? "");
  if (!m) return null;
  const mes = Number(m[2]);
  if (mes < 1 || mes > 12) return null;
  return `${Number(m[3])} de ${MESES[mes - 1]}`;
}

export type Detalhes = { sobre: string; local: string; genero: string; aniversario: string; mostrarAniversario: boolean };
export type ResultadoDetalhes = { ok: true; valor: Detalhes } | { ok: false; campo: "sobre" | "local" | "genero" | "aniversario"; erro: string };

export function validarDetalhes(d: Detalhes, hoje = new Date()): ResultadoDetalhes {
  const sobre = d.sobre.replace(/\r\n/g, "\n").trim();
  if (sobre.length > LIMITES.sobre) return { ok: false, campo: "sobre", erro: `O Sobre mim pode ter até ${LIMITES.sobre} caracteres.` };
  const local = d.local.replace(/\s+/g, " ").trim();
  if (local.length > LIMITES.local) return { ok: false, campo: "local", erro: `A localização pode ter até ${LIMITES.local} caracteres.` };
  if (!GENEROS.some((g) => g.value === d.genero)) return { ok: false, campo: "genero", erro: "Escolha uma das opções." };
  let aniversario = d.aniversario.trim();
  if (aniversario) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(aniversario);
    const dt = m ? new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))) : null;
    if (!m || !dt || dt.getUTCMonth() !== Number(m[2]) - 1 || dt.getUTCDate() !== Number(m[3]) || Number(m[1]) < 1900) return { ok: false, campo: "aniversario", erro: "Data inválida." };
    const limite = new Date(Date.UTC(hoje.getUTCFullYear() - IDADE_MINIMA, hoje.getUTCMonth(), hoje.getUTCDate()));
    if (dt > limite) return { ok: false, campo: "aniversario", erro: `É preciso ter ${IDADE_MINIMA} anos ou mais.` };
  } else aniversario = "";
  return { ok: true, valor: { sobre, local, genero: d.genero, aniversario, mostrarAniversario: !!aniversario && d.mostrarAniversario } };
}
