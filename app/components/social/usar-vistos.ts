// Quem já apareceu nas sugestões, lembrado neste aparelho: quem nunca apareceu vem antes, depois quem apareceu há mais tempo.
const CHAVE = "ap-sugestoes-vistas";
const PRAZO = 30 * 86_400_000;

function ler(): Record<string, number> {
  try {
    const bruto = JSON.parse(localStorage.getItem(CHAVE) ?? "{}") as Record<string, number>;
    return Object.fromEntries(Object.entries(bruto).filter(([, quando]) => Date.now() - quando < PRAZO));
  } catch {
    return {};
  }
}

export function ordenarPorVistos<T extends { username: string }>(lista: T[], vistos: Record<string, number>): T[] {
  return [...lista].sort((a, b) => (vistos[a.username] ?? 0) - (vistos[b.username] ?? 0));
}
export const novosPrimeiro = <T extends { username: string }>(lista: T[]) => ordenarPorVistos(lista, ler());

export function marcarVistos(usernames: string[]) {
  try {
    const agora = Date.now();
    localStorage.setItem(CHAVE, JSON.stringify({ ...ler(), ...Object.fromEntries(usernames.map((u) => [u, agora])) }));
  } catch {
    // Sem armazenamento (aba anônima cheia): só não lembra.
  }
}
