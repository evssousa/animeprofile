// O número do ícone de Mensagens no topo: alimentado pelo sino (a cada 60 s) e pelas próprias telas de Mensagens.
import { useSyncExternalStore } from "react";

let valor: number | null = null;
const ouvintes = new Set<() => void>();

export function definirContagem(n: number) {
  if (n === valor) return;
  valor = n;
  ouvintes.forEach((f) => f());
}

export function useContagemMensagens(inicial: number): number {
  const v = useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    () => valor,
    () => null,
  );
  return v ?? inicial;
}
