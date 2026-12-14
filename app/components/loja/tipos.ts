// Tipos e contas compartilhadas pela tela /loja (tudo roda no navegador, sobre o que o loader entregou).
import type { EstadoItem, ItemLoja, TipoLoja } from "~/lib/loja/regras";
import type { EstadoLoja } from "~/server/loja/loja.server";
import type { VisualConta } from "~/server/loja/visual.server";

export const nf = new Intl.NumberFormat("pt-BR");
export { PLURAL_TIPO, ROTULO_TIPO } from "~/lib/loja/areas";
export const chave = (i: Pick<ItemLoja, "tipo" | "id">) => `${i.tipo}:${i.id}`;

export type Resposta = { ok?: true; intent?: "comprar" | "equipar"; estado?: EstadoLoja; pago?: number; erro?: string; codigo?: string; preco?: number };

/** Visual montado no navegador: o que a pessoa usa, com o item em prova por cima. */
export function montarVisual(catalogo: ItemLoja[], eq: Pick<EstadoLoja["equipado"], "moldura" | "cor" | "emblema" | "especiais"> & Partial<EstadoLoja["equipado"]>, especiais: EstadoLoja["especiais"], prova: ItemLoja | null): Pick<VisualConta, "moldura" | "cor" | "emblema" | "visita" | "titulo" | "comentario" | "especiais"> {
  const por = (tipo: TipoLoja, id: string | null) => (id ? catalogo.find((i) => i.tipo === tipo && i.id === id) : undefined);
  const moldura = prova?.tipo === "moldura" ? prova : por("moldura", eq.moldura);
  const cor = prova?.tipo === "cor" ? prova : por("cor", eq.cor);
  const emblema = prova?.tipo === "emblema" ? prova : por("emblema", eq.emblema);
  const visita = prova?.tipo === "visita" ? prova : por("visita", eq.visita ?? null);
  const titulo = prova?.tipo === "titulo" ? prova : por("titulo", eq.titulo ?? null);
  const comentario = prova?.tipo === "comentario" ? prova : por("comentario", eq.comentario ?? null);
  return {
    comentario: comentario?.visual.chave && comentario.visual.tom ? { forma: comentario.visual.chave, cor: comentario.visual.tom, corClara: comentario.visual.corClara ?? null } : undefined,
    titulo: titulo?.visual.chave ? { texto: titulo.nome, tom: titulo.visual.chave, raro: titulo.categoria === "especial" } : undefined,
    visita: visita?.visual.chave ? { chave: visita.visual.chave } : undefined,
    moldura: moldura?.visual.imagem && moldura.visual.encaixe ? { imagem: moldura.visual.imagem, encaixe: moldura.visual.encaixe } : undefined,
    cor: cor?.visual.cor ? { cor: cor.visual.cor, corClara: cor.visual.corClara ?? null } : undefined,
    emblema: emblema?.visual.icone ? { icone: emblema.visual.icone, tom: emblema.visual.tom ?? null, nome: emblema.nome, animado: emblema.visual.animado } : undefined,
    especiais: especiais.filter((e) => eq.especiais.includes(e.id)).map((e) => ({ nome: e.nome, imagem: e.imagem, emoji: e.emoji })),
  };
}

export type LinhaItem = { item: ItemLoja; estado: EstadoItem; preco: number; falta: number };
