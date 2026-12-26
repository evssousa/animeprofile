// Categorias da Loja: ordem no menu, textos e o endereço (slug) de cada tipo. Puro.
import type { TipoLoja } from "./regras";

/** Ordem das categorias no menu da Loja. */
export const ORDEM_TIPOS: readonly TipoLoja[] = [
  "moldura", "aura", "cor", "efeito", "titulo", "emblema", "pilula", "comentario", "curtida", "assinatura",
  "visita", "capa", "fundo", "modelo", "fonte", "status", "favoritos", "cartao", "marca",
];
/** Endereço antigo por área (`?area=`): cai na primeira categoria dela. */
export const TIPO_DA_AREA: Record<string, TipoLoja> = { foto: "moldura", nome: "cor", perfil: "visita", comentarios: "comentario", conta: "cartao" };

/** Singular (item em prova), plural curto (aba do tipo) e o texto da contagem. */
export const ROTULO_TIPO: Record<TipoLoja, string> = {
  moldura: "Moldura", aura: "Aura", titulo: "Título", cor: "Cor do nome", efeito: "Efeito do nome", emblema: "Emblema", pilula: "Pílula do nome",
  capa: "Capa", fundo: "Fundo do perfil", modelo: "Modelo do perfil", visita: "Efeito ao abrir o perfil", fonte: "Fonte da bio", status: "Status do dia",
  favoritos: "Favoritos extras", comentario: "Estilo do comentário", curtida: "Ícone da curtida", assinatura: "Assinatura", marca: "Cor do site", cartao: "Cartão para compartilhar",
};
export const ABA_TIPO: Record<TipoLoja, string> = {
  moldura: "Molduras", aura: "Auras", titulo: "Títulos", cor: "Cores", efeito: "Efeitos do nome", emblema: "Emblemas", pilula: "Pílulas",
  capa: "Capas", fundo: "Fundos", modelo: "Modelos", visita: "Efeitos", fonte: "Fontes da bio", status: "Status", favoritos: "Favoritos",
  comentario: "Comentários", curtida: "Curtida", assinatura: "Assinatura", marca: "Cor do site", cartao: "Cartões",
};
/** Endereço de cada tipo (`?tipo=`). Os antigos `?aba=molduras|cores|emblemas` continuam valendo. */
export const SLUG_TIPO: Record<TipoLoja, string> = {
  moldura: "molduras", aura: "auras", titulo: "titulos", cor: "cores", efeito: "efeitos", emblema: "emblemas", pilula: "pilulas",
  capa: "capas", fundo: "fundos", modelo: "modelos", visita: "visitas", fonte: "fontes", status: "status", favoritos: "favoritos",
  comentario: "estilos", curtida: "curtida", assinatura: "assinatura", marca: "cor-do-site", cartao: "cartoes",
};
export const TIPO_POR_SLUG = Object.fromEntries(Object.entries(SLUG_TIPO).map(([t, s]) => [s, t as TipoLoja])) as Record<string, TipoLoja>;
