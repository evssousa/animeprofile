// "Agora não" nas sugestões: lembrado neste aparelho por 30 dias, sem guardar nada no servidor.
import { useEffect, useState } from "react";

const CHAVE = "ap-sugestoes-dispensadas";
const PRAZO = 30 * 86_400_000;

function ler(): Record<string, number> {
  try {
    const bruto = JSON.parse(localStorage.getItem(CHAVE) ?? "{}") as Record<string, number>;
    return Object.fromEntries(Object.entries(bruto).filter(([, quando]) => Date.now() - quando < PRAZO));
  } catch {
    return {};
  }
}

export function useDispensados() {
  const [fora, setFora] = useState<Record<string, number>>({});
  useEffect(() => setFora(ler()), []);
  return {
    escondido: (username: string) => username in fora,
    dispensar: (username: string) => {
      const novo = { ...ler(), [username]: Date.now() };
      localStorage.setItem(CHAVE, JSON.stringify(novo));
      setFora(novo);
    },
  };
}
