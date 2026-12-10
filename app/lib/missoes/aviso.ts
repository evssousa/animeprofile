// Aviso "Missão completa" (docs/plano-missoes.md): quem completa uma missão chama `avisarMissao`; o componente `AvisoMissao`
// (montado uma vez na raiz) mostra a faixa por 5 s. Só no navegador.
type Ouvinte = (titulos: string[]) => void;
const ouvintes = new Set<Ouvinte>();

export function avisarMissao(titulos: readonly string[] | undefined | null) {
  if (!titulos?.length) return;
  ouvintes.forEach((f) => f([...titulos]));
}

export function ouvirMissao(f: Ouvinte) {
  ouvintes.add(f);
  return () => {
    ouvintes.delete(f);
  };
}
