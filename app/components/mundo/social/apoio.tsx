// Peças pequenas do Quarto Otaku social (docs/plano-quarto-otaku-social.md): ícone de cada interação, rosto do boneco,
// leitura do "meu quarto" no navegador (/api/eu/quarto) e o envio de interações e curtidas.
import { useEffect, useState } from "react";
import type { LacoVisto } from "~/lib/mundo/lacos";
import { Hand, Heart, HeartHandshake, Music, Pointer, Sparkles, Swords, type LucideIcon } from "lucide-react";
import type { Look } from "~/lib/mundo/avatar";
import type { Modelo } from "~/lib/mundo/modelo";

const ICONES: Record<string, LucideIcon> = { Hand, Heart, HeartHandshake, Music, Pointer, Sparkles, Swords };
export const iconeInteracao = (nome: string): LucideIcon => ICONES[nome] ?? Sparkles;

/** Rosto do boneco (ou a inicial), redondo. */
export function Rosto({ url, nome, tamanho = "size-10", className = "" }: { url: string | null; nome: string; tamanho?: string; className?: string }) {
  return url ? (
    <img src={url} alt="" loading="lazy" className={`${tamanho} shrink-0 rounded-full bg-[#f4efe4] object-cover ring-2 ring-surface ${className}`} />
  ) : (
    <span aria-hidden className={`${tamanho} grid shrink-0 place-items-center rounded-full bg-gradient-brand text-[0.8rem] font-bold text-white ring-2 ring-surface ${className}`}>
      {nome.charAt(0).toUpperCase()}
    </span>
  );
}

export type Vestivel = { id: number; slot: string | null; freeColors: boolean; model: Modelo };
export type BonecoDados = { look: Look; vestiveis: Vestivel[] };
export type MeuQuarto = { carregado: boolean; logado: boolean; username: string | null; nome: string; boneco: (BonecoDados & { padrao: boolean }) | null; novas: number; curtiu: boolean };

const VAZIO: MeuQuarto = { carregado: false, logado: false, username: null, nome: "", boneco: null, novas: 0, curtiu: false };

/** O meu boneco, as interações novas e se curti o quarto de `de`. Só pergunta ao servidor com o marcador de sessão. */
export function useMeuQuarto(de?: string | null): MeuQuarto & { setCurtiu: (v: boolean) => void } {
  const [m, setM] = useState<MeuQuarto>(VAZIO);
  useEffect(() => {
    if (!document.documentElement.dataset.logado) return setM({ ...VAZIO, carregado: true });
    let vivo = true;
    fetch(`/api/eu/quarto${de ? `?de=${encodeURIComponent(de)}` : ""}`, { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j) => vivo && setM(j.logado ? { carregado: true, logado: true, username: j.username ?? null, nome: j.nome ?? "", boneco: j.boneco ?? null, novas: j.novas ?? 0, curtiu: Boolean(j.curtiu) } : { ...VAZIO, carregado: true }))
      .catch(() => vivo && setM({ ...VAZIO, carregado: true }));
    return () => {
      vivo = false;
    };
  }, [de]);
  return { ...m, setCurtiu: (v) => setM((x) => ({ ...x, curtiu: v })) };
}

/** O boneco público de um @ (cena de uma interação recebida). */
export async function buscarBoneco(username: string): Promise<(BonecoDados & { nome: string }) | null> {
  const r = await fetch(`/api/eu/quarto?boneco=${encodeURIComponent(username)}`, { credentials: "same-origin" }).catch(() => null);
  if (!r?.ok) return null;
  const j = await r.json().catch(() => null);
  return j?.ok ? { nome: j.boneco.nome, look: j.boneco.look, vestiveis: j.boneco.vestiveis } : null;
}

export type Resposta = { ok: true; para?: string; curtidas?: number; curtiu?: boolean; laco?: LacoVisto; subiu?: string | null; marco?: { dias: number; ap: number } | null } | { ok: false; erro: string };

/** Meu laço com alguém (null sem conta ou se for eu). */
export async function buscarLaco(username: string): Promise<LacoVisto | null> {
  const r = await fetch(`/api/eu/quarto?laco=${encodeURIComponent(username)}`, { credentials: "same-origin" }).catch(() => null);
  const j = r?.ok ? ((await r.json().catch(() => null)) as { laco?: LacoVisto | null } | null) : null;
  return j?.laco ?? null;
}

/** POST em /api/eu/quarto (interagir, curtir, descurtir). */
export async function pedirQuarto(campos: Record<string, string>): Promise<Resposta> {
  const f = new FormData();
  for (const [k, v] of Object.entries(campos)) f.set(k, v);
  const r = await fetch("/api/eu/quarto", { method: "POST", body: f, credentials: "same-origin" }).catch(() => null);
  if (!r) return { ok: false, erro: "Sem conexão. Tente de novo." };
  const j = await r.json().catch(() => null);
  return j ?? { ok: false, erro: "Não deu agora. Tente de novo." };
}
