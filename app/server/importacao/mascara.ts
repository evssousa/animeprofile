// Dado pessoal na tela de importação e no log: sempre mascarado.

/** "joaosilva@gmail.com" → "jo***@gmail.com". */
export function mascararEmail(email: string | null | undefined): string {
  if (!email) return "—";
  const [u, d] = email.split("@");
  if (!d) return "***";
  return `${u.slice(0, 2)}***@${d}`;
}

/** Primeiros 8 caracteres de um id ("3f2a9b1c…"). */
export const idCurto = (id: string) => `${id.slice(0, 8)}…`;
