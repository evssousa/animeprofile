// Navegação da Loja: áreas (onde o item aparece) com os tipos de cada uma, e o endereço (slug) de cada tipo. Puro.
import type { TipoLoja } from "./regras";

export type AreaLoja = "foto" | "nome" | "perfil" | "comentarios" | "conta";
export const AREAS: { id: AreaLoja; rotulo: string; tipos: TipoLoja[] }[] = [
  { id: "foto", rotulo: "Foto", tipos: ["moldura", "forma", "aura"] },
  { id: "nome", rotulo: "Nome", tipos: ["titulo", "cor", "efeito", "emblema", "pilula"] },
  { id: "perfil", rotulo: "Perfil", tipos: ["capa", "destaque", "fundo", "modelo", "visita", "fonte", "status", "favoritos"] },
  { id: "comentarios", rotulo: "Comentários", tipos: ["comentario", "curtida", "assinatura"] },
  { id: "conta", rotulo: "Conta", tipos: ["marca", "cartao"] },
];

/** Singular (painel "Seu visual"), plural curto (aba do tipo) e o texto da contagem. */
export const ROTULO_TIPO: Record<TipoLoja, string> = {
  moldura: "Moldura", forma: "Forma do avatar", aura: "Aura", titulo: "Título", cor: "Cor do nome", efeito: "Efeito do nome", emblema: "Emblema", pilula: "Pílula do nome",
  capa: "Capa", destaque: "Cor de destaque", fundo: "Fundo do perfil", modelo: "Modelo do perfil", visita: "Efeito de visita", fonte: "Fonte da bio", status: "Status do dia",
  favoritos: "Favoritos extras", comentario: "Estilo do comentário", curtida: "Ícone da curtida", assinatura: "Assinatura", marca: "Cor do site", cartao: "Cartão para compartilhar",
};
export const ABA_TIPO: Record<TipoLoja, string> = {
  moldura: "Molduras", forma: "Formas", aura: "Auras", titulo: "Títulos", cor: "Cores", efeito: "Efeitos", emblema: "Emblemas", pilula: "Pílulas",
  capa: "Capas", destaque: "Destaque", fundo: "Fundos", modelo: "Modelos", visita: "Efeitos de visita", fonte: "Fontes da bio", status: "Status", favoritos: "Favoritos",
  comentario: "Estilos", curtida: "Curtida", assinatura: "Assinatura", marca: "Cor do site", cartao: "Cartões",
};
export const PLURAL_TIPO: Record<TipoLoja, string> = {
  moldura: "molduras", forma: "formas", aura: "auras", titulo: "títulos", cor: "cores do nome", efeito: "efeitos do nome", emblema: "emblemas", pilula: "pílulas",
  capa: "capas", destaque: "cores de destaque", fundo: "fundos", modelo: "modelos", visita: "efeitos de visita", fonte: "fontes", status: "status", favoritos: "pacotes de vagas",
  comentario: "estilos de comentário", curtida: "ícones de curtida", assinatura: "itens", marca: "cores do site", cartao: "cartões",
};
/** Endereço de cada tipo (`?tipo=`). Os antigos `?aba=molduras|cores|emblemas` continuam valendo. */
export const SLUG_TIPO: Record<TipoLoja, string> = {
  moldura: "molduras", forma: "formas", aura: "auras", titulo: "titulos", cor: "cores", efeito: "efeitos", emblema: "emblemas", pilula: "pilulas",
  capa: "capas", destaque: "destaque", fundo: "fundos", modelo: "modelos", visita: "visitas", fonte: "fontes", status: "status", favoritos: "favoritos",
  comentario: "estilos", curtida: "curtida", assinatura: "assinatura", marca: "cor-do-site", cartao: "cartoes",
};
export const TIPO_POR_SLUG = Object.fromEntries(Object.entries(SLUG_TIPO).map(([t, s]) => [s, t as TipoLoja])) as Record<string, TipoLoja>;
export const areaDoTipo = (t: TipoLoja) => AREAS.find((a) => a.tipos.includes(t))!;
