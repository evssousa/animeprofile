// Envio da foto e da capa (POST /configuracoes/foto). Fora do formulário principal: depois do encaixe, a imagem já fica salva.
import { useEffect, useRef, useState } from "react";
import { useFetcher, useRevalidator } from "react-router";
import { textoDoCorte, type Corte } from "~/lib/encaixe";

const MAX = 5 * 1024 * 1024;

export function useEnviarFoto(tipo: "avatar" | "capa", atual: string | null) {
  const f = useFetcher<{ url?: string | null; erro?: string }>();
  const rev = useRevalidator();
  const input = useRef<HTMLInputElement>(null);
  const url = f.data && "url" in f.data ? f.data.url ?? null : atual;
  const enviando = f.state !== "idle";
  const pronto = useRef(false);
  useEffect(() => {
    if (f.state === "idle" && pronto.current) {
      pronto.current = false;
      rev.revalidate();
    }
    if (f.state !== "idle") pronto.current = true;
  }, [f.state, rev]);
  /** A imagem escolhida, esperando o encaixe. */
  const [encaixando, setEncaixando] = useState<File | null>(null);
  const mandar = (campos: Record<string, string | File>) => {
    const d = new FormData();
    d.set("tipo", tipo);
    for (const [k, v] of Object.entries(campos)) d.set(k, v);
    f.submit(d, { method: "post", action: "/configuracoes/foto", encType: "multipart/form-data" });
  };
  /** Abre o encaixe; devolve o motivo quando a imagem não serve. */
  const escolhida = (arquivo: File | null) => {
    if (!arquivo) return null;
    if (arquivo.size > MAX) return "Imagem muito grande: até 5 MB.";
    setEncaixando(arquivo);
    return null;
  };
  const usar = (corte: Corte) => {
    if (encaixando) mandar({ arquivo: encaixando, corte: textoDoCorte(corte) });
    setEncaixando(null);
  };
  return { tipo, url, enviando, erro: f.data?.erro ?? null, input, escolher: () => input.current?.click(), escolhida, encaixando, usar, desistir: () => setEncaixando(null), remover: () => mandar({ remover: "1" }) };
}
