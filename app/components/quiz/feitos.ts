// O que esta pessoa já tirou em cada quiz. Fica só no aparelho dela (localStorage), com ou sem conta; o HTML continua igual para todos.
import { useEffect, useState } from "react";

const CHAVE = "ap-quiz";
const AVISO = "ap:quiz";
/** `r`: nome do resultado; `n` e `t`: acertos e total (só no quiz de conhecimento). */
export type Feito = { r: string; n?: number; t?: number };
export type Feitos = Record<string, Feito>;

export function lerFeitos(): Feitos {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) ?? "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

/** Personalidade guarda o último resultado; conhecimento, o melhor. */
export function guardarFeito(slug: string, feito: Feito) {
  const todos = lerFeitos();
  if (feito.n != null && (todos[slug]?.n ?? -1) > feito.n) return;
  todos[slug] = feito;
  try {
    localStorage.setItem(CHAVE, JSON.stringify(todos));
    dispatchEvent(new Event(AVISO));
  } catch {
    // Navegação privada ou sem espaço: o quiz funciona igual, só não lembra.
  }
}

export function useFeitos(): Feitos {
  const [feitos, setFeitos] = useState<Feitos>({});
  useEffect(() => {
    const ler = () => setFeitos(lerFeitos());
    ler();
    addEventListener(AVISO, ler);
    addEventListener("storage", ler);
    return () => {
      removeEventListener(AVISO, ler);
      removeEventListener("storage", ler);
    };
  }, []);
  return feitos;
}

export const textoDoFeito = (f: Feito) => (f.n != null ? `Seu melhor: ${f.n} de ${f.t}` : `Você tirou ${f.r}`);
