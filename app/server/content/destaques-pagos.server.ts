// Destaques pagos no ar agora (docs/plano-extras-patrocinado.md). Lidos da agenda (sponsored_boosts), com cache de 1 minuto.
import { EXTRAS, type ExtraCodigo } from "~/patrocinado/config";
import { cached } from "~/server/cache.server";
import { postsComExtra, type PostCard } from "./posts.server";

export interface DestaquesPagos {
  principal: PostCard | null;
  home: PostCard | null;
  capa: PostCard | null;
  laterais: PostCard[];
  leiaTambem: PostCard[];
}

const VAZIO: DestaquesPagos = { principal: null, home: null, capa: null, laterais: [], leiaTambem: [] };

const semRepetir = (itens: PostCard[]) => itens.filter((p, i) => itens.findIndex((x) => x.id === p.id) === i);

export function destaquesPagos(): Promise<DestaquesPagos> {
  return cached("destaques-pagos", 60_000, async () => {
    const ler = (c: ExtraCodigo) => postsComExtra(c, EXTRAS[c].capacidade ?? 1);
    const [principal, home, capa, lateral, leia] = await Promise.all([ler("home_principal"), ler("home_log"), ler("capa_lista"), ler("lateral"), ler("leia_tambem")]);
    return {
      principal: principal[0] ?? null,
      // Nunca o mesmo anúncio duas vezes na home.
      home: home.find((p) => p.id !== principal[0]?.id) ?? null,
      capa: capa[0] ?? null,
      laterais: semRepetir(lateral),
      leiaTambem: semRepetir(leia),
    };
  }).catch((e) => {
    console.error("[destaques]", e);
    return VAZIO;
  });
}

/** Um destaque ao acaso (vários anunciantes dividem as exibições). */
export function sortear<T extends { id: string }>(lista: T[], tirarId?: string): T | null {
  const boas = lista.filter((x) => x.id !== tirarId);
  return boas.length ? boas[Math.floor(Math.random() * boas.length)] : null;
}
