// Quando o saldo de AP Coins aparece e para onde o chip leva (docs/plano-loja-coins.md). Puro: pode ir ao navegador.
import type { SistemaId } from "~/lib/sistemas";

type Visivel = (id: SistemaId) => boolean;

/** AP Coins se ganham no check-in e se gastam em figurinhas ou na loja: basta um deles aberto. */
export const apVisivel = (v: Visivel) => v("checkin") || v("figurinhas") || v("loja");

/** Onde gastar (ou ganhar) AP Coins, do mais útil ao menos. */
export const destinoAp = (v: Visivel) => (v("loja") ? "/loja" : v("figurinhas") ? "/figurinhas" : "/check-in");
