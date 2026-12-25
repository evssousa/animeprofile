// Itens novos do Quarto Otaku (dezembro de 2026): entram sozinhos no catálogo quando o servidor sobe. docs/plano-quarto-otaku-2.md.
import { MOVEIS_DE_EPOCA, ROUPAS_DE_EPOCA } from "./de-epoca";
import { MOVEIS_NOVOS as FIXOS } from "./moveis";
import type { MovelNovo } from "./base";
import { ROUPAS_NOVAS as ROUPAS_FIXAS, type RoupaNova } from "./roupas";
export type { MovelNovo, RoupaNova };
export const MOVEIS_NOVOS: MovelNovo[] = [...MOVEIS_DE_EPOCA, ...FIXOS];
export const ROUPAS_NOVAS: RoupaNova[] = [...ROUPAS_DE_EPOCA, ...ROUPAS_FIXAS];
