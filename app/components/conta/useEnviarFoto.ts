// Envio da foto e da capa na hora (POST /configuracoes/foto). Fora do formulário principal: a imagem já fica salva ao escolher.
import { useEffect, useRef } from "react";
import { useFetcher, useRevalidator } from "react-router";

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
  const enviar = (arquivo: File | null, remover = false) => {
    const d = new FormData();
    d.set("tipo", tipo);
    if (remover) d.set("remover", "1");
    else if (arquivo) {
      if (arquivo.size > MAX) return "Imagem muito grande: até 5 MB.";
      d.set("arquivo", arquivo);
    } else return null;
    f.submit(d, { method: "post", action: "/configuracoes/foto", encType: "multipart/form-data" });
    return null;
  };
  return { url, enviando, erro: f.data?.erro ?? null, input, escolher: () => input.current?.click(), enviar };
}
