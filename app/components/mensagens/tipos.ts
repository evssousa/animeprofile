import type { MotivoNegado } from "~/server/comentarios/escrita.server";
import type { ItemLista } from "~/lib/mensagens";

export type ListaMensagens = { conversas: ItemLista[]; pedidos: ItemLista[] };
/** O que a moldura entrega à conversa aberta. */
export type ContextoMensagens = { atualizarLista: () => Promise<void>; falta: MotivoNegado | null; boneco: string | null; agora: number; gifChave: string | null };
